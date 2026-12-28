from rest_framework.permissions import BasePermission, SAFE_METHODS

from .models import User


class IsManagerOrReadOnly(BasePermission):

    def has_permission(self, request, view):
        # Dostop je dovoljen samo prijavljenim uporabnikom
        if not request.user or not request.user.is_authenticated:
            return False

        # Prijavljeni uporabniki lahko pregledujejo vire
        if request.method in SAFE_METHODS:
            return True

        # Vire lahko spreminja samo upravitelj
        return request.user.role == User.Role.MANAGER