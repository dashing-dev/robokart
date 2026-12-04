"""Academy business operations. Every multi-step change happens here inside one transaction."""
from datetime import date

from django.db import transaction
from django.utils import timezone

from apps.accounts.constants import INSTRUCTOR, STUDENT
from apps.accounts.services import assign_role
from apps.audit.services import record as audit
from apps.common.exceptions import ApiValidationError

from .models import (
    AttendanceRecord, AttendanceSession, Batch, BatchInstructor, CompletionRecord, Enrollment,
    StudentProfile,
)

Status = Enrollment.Status


def _fail(field, message, code="validation_error"):
    raise ApiValidationError({field: [message]}, api_code=code)


# --- students -----------------------------------------------------------------------------------
@transaction.atomic
def link_student_user(student, user, *, actor=None):
    """Attach a login to a student record and give the user the `student` role."""
    if hasattr(user, "student_profile") and user.student_profile.pk != student.pk:
        _fail("user_id", "This user is already linked to another student.")
    student.user = user
    student.save(update_fields=["user", "updated_at"])
    assign_role(user, STUDENT, granted_by=actor)
    audit("student.user_linked", actor=actor, target=student, changes={"user_id": user.pk})


# --- batches --------------------------------------------------------------------------------------
@transaction.atomic
def assign_instructor(batch, user, *, actor=None):
    if not user.is_active or not user.has_role(INSTRUCTOR):
        _fail("user_id", "The selected user does not have the instructor role.")
    obj, created = BatchInstructor.objects.get_or_create(batch=batch, instructor=user)
    if created:
        audit("batch.instructor_assigned", actor=actor, target=batch, changes={"user_id": user.pk})
    return obj


@transaction.atomic
def remove_instructor(batch, user, *, actor=None):
    deleted, _ = BatchInstructor.objects.filter(batch=batch, instructor=user).delete()
    if deleted:
        audit("batch.instructor_removed", actor=actor, target=batch, changes={"user_id": user.pk})
    return bool(deleted)


# --- enrollment --------------------------------------------------------------------------------
def _check_batch_fits(enrollment_program_id, batch, *, exclude_enrollment_id=None):
    """Caller must hold a row lock on `batch` (select_for_update) so capacity checks cannot race."""
    if batch.program_id != enrollment_program_id:
        _fail("batch_id", "This batch belongs to a different program.")
    if batch.status in (Batch.Status.COMPLETED, Batch.Status.CANCELLED):
        _fail("batch_id", "This batch is not accepting students.")
    if batch.capacity is not None:
        taken = batch.enrollments.filter(status__in=Enrollment.OPEN_STATUSES)
        if exclude_enrollment_id:
            taken = taken.exclude(pk=exclude_enrollment_id)
        if taken.count() >= batch.capacity:
            _fail("batch_id", "This batch is full.", code="batch_full")


@transaction.atomic
def enroll_student(student, program, *, batch=None, status=Status.PENDING, actor=None):
    if not student.is_active:
        _fail("student_id", "This student record is inactive.")
    if status not in (Status.INQUIRY, Status.PENDING, Status.ACTIVE):
        _fail("status", "A new enrollment must start as inquiry, pending or active.")
    if status in Enrollment.OPEN_STATUSES and Enrollment.objects.filter(
        student=student, program=program, status__in=Enrollment.OPEN_STATUSES
    ).exists():
        _fail("program_id", "The student already has an open enrollment in this program.", code="duplicate_enrollment")
    if batch is not None:
        batch = Batch.objects.select_for_update().get(pk=batch.pk)
        _check_batch_fits(program.pk, batch)
    enrollment = Enrollment.objects.create(student=student, program=program, batch=batch, status=status)
    audit("enrollment.created", actor=actor, target=enrollment,
          changes={"student_id": student.pk, "program_id": program.pk, "status": status})
    return enrollment


@transaction.atomic
def change_enrollment_status(enrollment, new_status, *, actor=None):
    enrollment = Enrollment.objects.select_for_update().get(pk=enrollment.pk)
    old = enrollment.status
    if new_status == old:
        return enrollment
    if new_status == Status.COMPLETED:
        _fail("status", "Use the complete action to mark an enrollment as completed.", code="invalid_transition")
    if new_status not in Enrollment.TRANSITIONS[old]:
        _fail("status", f"Cannot change status from {old} to {new_status}.", code="invalid_transition")
    if new_status in Enrollment.OPEN_STATUSES and Enrollment.objects.filter(
        student=enrollment.student, program=enrollment.program, status__in=Enrollment.OPEN_STATUSES
    ).exclude(pk=enrollment.pk).exists():
        _fail("status", "The student already has an open enrollment in this program.", code="duplicate_enrollment")
    if new_status == Status.ACTIVE and enrollment.batch_id:
        batch = Batch.objects.select_for_update().get(pk=enrollment.batch_id)
        _check_batch_fits(enrollment.program_id, batch, exclude_enrollment_id=enrollment.pk)
    enrollment.status = new_status
    enrollment.save(update_fields=["status"])
    audit("enrollment.status_changed", actor=actor, target=enrollment, changes={"from": old, "to": new_status})
    return enrollment


@transaction.atomic
def place_in_batch(enrollment, batch, *, actor=None):
    enrollment = Enrollment.objects.select_for_update().get(pk=enrollment.pk)
    if enrollment.status not in (Status.PENDING, Status.ACTIVE, Status.INQUIRY):
        _fail("batch_id", "Only inquiry, pending or active enrollments can be placed in a batch.")
    if batch is not None:
        batch = Batch.objects.select_for_update().get(pk=batch.pk)
        _check_batch_fits(enrollment.program_id, batch, exclude_enrollment_id=enrollment.pk)
    old = enrollment.batch_id
    enrollment.batch = batch
    enrollment.save(update_fields=["batch"])
    audit("enrollment.batch_changed", actor=actor, target=enrollment,
          changes={"from": old, "to": batch.pk if batch else None})
    return enrollment


@transaction.atomic
def complete_enrollment(enrollment, *, completed_on=None, grade="", remarks="", actor=None):
    enrollment = Enrollment.objects.select_for_update().get(pk=enrollment.pk)
    if enrollment.status != Status.ACTIVE:
        _fail("status", "Only an active enrollment can be completed.", code="invalid_transition")
    completed_on = completed_on or timezone.localdate()
    enrollment.status = Status.COMPLETED
    enrollment.completed_at = timezone.now()
    enrollment.save(update_fields=["status", "completed_at"])
    CompletionRecord.objects.create(
        enrollment=enrollment, completed_on=completed_on, grade=grade, remarks=remarks, recorded_by=actor
    )
    audit("enrollment.completed", actor=actor, target=enrollment, changes={"grade": grade})
    return enrollment


# --- attendance ------------------------------------------------------------------------------------
@transaction.atomic
def open_session(batch, session_date: date, *, topic="", actor=None):
    if session_date < batch.start_date or (batch.end_date and session_date > batch.end_date):
        _fail("date", "The session date is outside the batch dates.")
    session, created = AttendanceSession.objects.get_or_create(
        batch=batch, date=session_date, defaults={"topic": topic, "created_by": actor}
    )
    if not created:
        _fail("date", "A session already exists for this batch on that date.", code="duplicate_session")
    return session


@transaction.atomic
def mark_attendance(session, entries, *, actor=None):
    """entries: [{"enrollment": Enrollment, "status": str, "note": str}]. Upserts one record each."""
    valid = {Enrollment.objects.get(pk=e["enrollment"].pk).pk for e in entries}
    allowed = set(
        session.batch.enrollments.filter(status__in=(Status.ACTIVE, Status.COMPLETED)).values_list("pk", flat=True)
    )
    outside = valid - allowed
    if outside:
        _fail("records", "Some enrollments are not active members of this batch.")
    saved = []
    for e in entries:
        obj, _ = AttendanceRecord.objects.update_or_create(
            session=session, enrollment=e["enrollment"],
            defaults={"status": e["status"], "note": e.get("note", ""), "marked_by": actor},
        )
        saved.append(obj)
    return saved
