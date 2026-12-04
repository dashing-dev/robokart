from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views_admin, views_me, views_public

router = SimpleRouter()
router.register("products", views_public.ProductViewSet, basename="product")
router.register("me/orders", views_me.MeOrderViewSet, basename="me-order")

admin_router = SimpleRouter()
admin_router.register("admin/categories", views_admin.CategoryViewSet, basename="admin-category")
admin_router.register("admin/products", views_admin.ProductViewSet, basename="admin-product")
admin_router.register("admin/variants", views_admin.VariantViewSet, basename="admin-variant")
admin_router.register("admin/coupons", views_admin.CouponViewSet, basename="admin-coupon")
admin_router.register("admin/orders", views_admin.OrderViewSet, basename="admin-order")

urlpatterns = [
    path("categories/", views_public.CategoryListView.as_view(), name="categories"),
    path("payment-methods/", views_public.PaymentMethodsView.as_view(), name="payment-methods"),
    path("orders/", views_me.OrderCreateView.as_view(), name="order-create"),
    path("admin/stock-movements/", views_admin.StockMovementList.as_view(), name="admin-stock-movements"),
] + router.urls + admin_router.urls
