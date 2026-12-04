SUPER_ADMIN = "super_admin"
ADMIN = "admin"
ACADEMY_MANAGER = "academy_manager"
INSTRUCTOR = "instructor"
SHOP_MANAGER = "shop_manager"
EVENT_EDITOR = "event_editor"
EVENT_MANAGER = "event_manager"
STAFF = "staff"
STUDENT = "student"
CUSTOMER = "customer"

ROLE_CHOICES = [
    (SUPER_ADMIN, "Super admin"),
    (ADMIN, "Admin"),
    (ACADEMY_MANAGER, "Academy manager"),
    (INSTRUCTOR, "Instructor"),
    (SHOP_MANAGER, "Shop manager"),
    (EVENT_EDITOR, "Event editor"),
    (EVENT_MANAGER, "Event manager"),
    (STAFF, "Staff"),
    (STUDENT, "Student"),
    (CUSTOMER, "Customer"),
]
ALL_ROLES = [code for code, _ in ROLE_CHOICES]

# Roles that may log in to Django Admin (is_staff). Students/customers never can.
ADMIN_SITE_ROLES = {
    SUPER_ADMIN, ADMIN, ACADEMY_MANAGER, INSTRUCTOR, SHOP_MANAGER, EVENT_EDITOR, EVENT_MANAGER, STAFF,
}

# Django Admin model permissions per role (kept in sync with API permissions).
# Value: {"app_label.model": ("add", "change", "delete", "view") subset}.
FULL = ("add", "change", "delete", "view")
VIEW = ("view",)
ACADEMY_MODELS = (
    "academy.programcategory", "academy.program", "academy.studentprofile", "academy.guardiancontact",
    "academy.batch", "academy.batchinstructor", "academy.enrollment", "academy.attendancesession",
    "academy.attendancerecord", "academy.assessment", "academy.completionrecord", "academy.studentproject",
)
CHANGE = ("view", "add", "change")
CERTIFICATE_MODELS = {"certificates.certificate": CHANGE, "certificates.certificateverificationlog": VIEW}
COMMERCE_MODELS = {
    "commerce.category": FULL, "commerce.product": FULL, "commerce.productimage": FULL, "commerce.productspec": FULL,
    "commerce.productvariant": ("view", "add", "change"), "commerce.stockmovement": VIEW,
    "commerce.coupon": ("view", "add", "change"), "commerce.commercesettings": ("view", "change"),
    "commerce.order": ("view", "change"), "commerce.orderitem": VIEW, "commerce.paymentrecord": VIEW,
    "commerce.shipment": ("view", "change"),
}
ROLE_MODEL_PERMISSIONS = {
    ADMIN: {
        "content.sitesettings": ("change", "view"),
        "content.sitestat": FULL,
        "content.page": FULL,
        **{m: FULL for m in ACADEMY_MODELS},
        **CERTIFICATE_MODELS,
        **COMMERCE_MODELS,
        "employees.staffprofile": ("view", "add", "change"),
        "accounts.user": VIEW,
    },
    ACADEMY_MANAGER: {**{m: FULL for m in ACADEMY_MODELS}, **CERTIFICATE_MODELS},
    SHOP_MANAGER: dict(COMMERCE_MODELS),
    # Instructors: only attendance/assessment work, further limited to assigned batches in the admin classes.
    INSTRUCTOR: {
        "academy.batch": VIEW,
        "academy.attendancesession": CHANGE,
        "academy.attendancerecord": CHANGE,
        "academy.assessment": CHANGE,
    },
    # More roles are filled in by later milestones (commerce, events, certificates...).
}
