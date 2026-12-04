from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("pages", views.PageViewSet, basename="page")

urlpatterns = [path("site/settings/", views.SiteSettingsView.as_view(), name="site-settings")] + router.urls
