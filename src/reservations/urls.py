from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import ResourceViewSet, ReservationViewSet, current_user

router = DefaultRouter()

router.register("resources", ResourceViewSet, basename="resource")
router.register("reservations", ReservationViewSet, basename="reservation")

urlpatterns = [
    # Podatki trenutno prijavljenega uporabnika
    path("me/", current_user, name="current-user"),
] + router.urls
