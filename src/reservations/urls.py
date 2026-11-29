from rest_framework.routers import DefaultRouter

from .views import ResourceViewSet, ReservationViewSet


router = DefaultRouter()
router.register("resources", ResourceViewSet, basename="resource")
router.register("reservations", ReservationViewSet, basename="reservation")

urlpatterns = router.urls
