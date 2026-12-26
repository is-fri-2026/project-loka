"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.contrib.auth.views import LoginView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import health_check

from reservations.web_views import (
    resource_list,
    reserve_resource,
    my_reservations,
    cancel_my_reservation,
)

urlpatterns = [
    # Preverjanje delovanja sistema
    path("health/", health_check, name="health-check"),

    path("admin/", admin.site.urls),

    # REST API
    path("api/", include("reservations.urls")),

    # Spletna aplikacija
    path(
        "login/",
        LoginView.as_view(
            template_name="reservations/login.html",
            next_page="resource-list",
        ),
        name="resident-login",
    ),
    path("resources/", resource_list, name="resource-list"),
    path(
        "resources/<int:resource_id>/reserve/",
        reserve_resource,
        name="reserve-resource",
    ),
    path("my-reservations/", my_reservations, name="my-reservations"),
    path(
        "my-reservations/<int:reservation_id>/cancel/",
        cancel_my_reservation,
        name="cancel-my-reservation",
    ),
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]