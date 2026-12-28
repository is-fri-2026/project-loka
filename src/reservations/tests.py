from datetime import timedelta, datetime, time, date, timezone as dt_timezone

from django.test import SimpleTestCase, TestCase
from django.utils import timezone
from rest_framework.test import APITestCase
from rest_framework import status

from .models import User, Resource, Reservation, Maintenance
from .services import cancel_reservation

from unittest.mock import patch
from .web_forms import ReservationForm


class ResourceTests(SimpleTestCase):
    def test_string_representation_is_resource_name(self):
        resource = Resource(name="Pralni stroj")

        self.assertEqual(str(resource), "Pralni stroj")

    def test_resource_has_capacity_one_by_default(self):
        resource = Resource(name="Pralni stroj")

        self.assertEqual(resource.capacity, 1)

    def test_resource_is_active_by_default(self):
        resource = Resource(name="Pralni stroj")

        self.assertTrue(resource.is_active)
        
class ReservationCancellationTests(TestCase):

    def setUp(self):
        # Ustvarimo stanovalca
        self.resident1 = User.objects.create_user(
            username="stanovalec1",
            email="stanovalec1@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        # Ustvarimo drugega stanovalca
        self.resident2 = User.objects.create_user(
            username="stanovalec2",
            email="stanovalec2@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        # Ustvarimo upravitelja
        self.manager = User.objects.create_user(
            username="upravitelj",
            email="upravitelj@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        # Ustvarimo vir
        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
            capacity=1,
        )

        # Ustvarimo rezervacijo drugega stanovalca
        start = timezone.now() + timedelta(days=1)

        self.reservation = Reservation.objects.create(
            user=self.resident2,
            resource=self.resource,
            start=start,
            end=start + timedelta(hours=1),
            status=Reservation.Status.ACTIVE,
        )

    def test_resident_can_cancel_own_reservation(self):
        cancel_reservation(
            user=self.resident2,
            reservation_id=self.reservation.id,
        )

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )

    def test_resident_cannot_cancel_other_residents_reservation(self):
        with self.assertRaises(Reservation.DoesNotExist):
            cancel_reservation(
                user=self.resident1,
                reservation_id=self.reservation.id,
            )

    def test_manager_can_cancel_other_residents_reservation(self):
        cancel_reservation(
            user=self.manager,
            reservation_id=self.reservation.id,
        )

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )
    
class ResourceAvailabilityTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser",
            email="testuser@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
            capacity=1,
        )

        self.client.force_authenticate(user=self.user)

        self.selected_date = timezone.localdate() + timedelta(days=2)

        self.start = timezone.make_aware(
            datetime.combine(self.selected_date, time(hour=10))
        )

        self.url = (
            f"/api/resources/{self.resource.id}/availability/"
            f"?date={self.selected_date.isoformat()}"
        )

    def test_available_slot_returns_true(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        slot = next(
            slot for slot in response.data["slots"]
            if slot["start"] == self.start.isoformat()
        )

        self.assertTrue(slot["available"])

    def test_reserved_slot_returns_false(self):
        Reservation.objects.create(
            user=self.user,
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
            status=Reservation.Status.ACTIVE,
        )

        response = self.client.get(self.url)

        slot = next(
            slot for slot in response.data["slots"]
            if slot["start"] == self.start.isoformat()
        )

        self.assertFalse(slot["available"])

    def test_maintenance_slot_returns_false(self):
        Maintenance.objects.create(
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
            description="Popravilo pralnega stroja",
        )

        response = self.client.get(self.url)

        slot = next(
            slot for slot in response.data["slots"]
            if slot["start"] == self.start.isoformat()
        )

        self.assertFalse(slot["available"])

    def test_inactive_resource_has_no_available_slots(self):
        self.resource.is_active = False
        self.resource.save()

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertTrue(
            all(not slot["available"] for slot in response.data["slots"])
        )

    def test_past_date_has_no_available_slots(self):
        past_date = timezone.localdate() - timedelta(days=1)

        url = (
            f"/api/resources/{self.resource.id}/availability/"
            f"?date={past_date.isoformat()}"
        )

        response = self.client.get(url)

        self.assertEqual(
            response.status_code, status.HTTP_200_OK
        )

        self.assertEqual(len(response.data["slots"]), 24)

        self.assertTrue(
            all(
                not slot["available"]
                for slot in response.data["slots"]
            )
        )

    def test_today_past_slots_are_unavailable(self):
        today = timezone.localdate()

        url = (
            f"/api/resources/{self.resource.id}/availability/"
            f"?date={today.isoformat()}"
        )

        now = timezone.now()
        response = self.client.get(url)

        self.assertEqual(
            response.status_code, status.HTTP_200_OK
        )

        for slot in response.data["slots"]:
            slot_start = datetime.fromisoformat(slot["start"])

            if slot_start < now:
                self.assertFalse(slot["available"])


class ReservationAPICancellationTests(APITestCase):

    def setUp(self):
        self.resident1 = User.objects.create_user(
            username="api_resident1",
            email="api_resident1@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.resident2 = User.objects.create_user(
            username="api_resident2",
            email="api_resident2@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.manager = User.objects.create_user(
            username="api_manager",
            email="api_manager@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
        )

        start = timezone.now() + timedelta(days=2)

        self.reservation = Reservation.objects.create(
            user=self.resident2,
            resource=self.resource,
            start=start,
            end=start + timedelta(hours=1),
        )

        self.url = (
            f"/api/reservations/{self.reservation.id}/cancel/"
        )

    def test_resident_can_cancel_own_reservation(self):
        self.client.force_authenticate(user=self.resident2)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 200)

        self.reservation.refresh_from_db()
        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )

    def test_resident_cannot_cancel_other_reservation(self):
        self.client.force_authenticate(user=self.resident1)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 404)

    def test_manager_can_cancel_any_reservation(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 200)

        self.reservation.refresh_from_db()
        self.assertEqual(
            self.reservation.status,
            Reservation.Status.CANCELLED,
        )

    def test_resident_cannot_delete_reservation(self):
        self.client.force_authenticate(user=self.resident2)

        response = self.client.delete(
            f"/api/reservations/{self.reservation.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

        self.assertTrue(
            Reservation.objects.filter(
                pk=self.reservation.id
            ).exists()
        )

    def test_manager_cannot_delete_reservation(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.delete(
            f"/api/reservations/{self.reservation.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )

        self.assertTrue(
            Reservation.objects.filter(
                pk=self.reservation.id
            ).exists()
        )

class ResourceAPIPermissionTests(APITestCase):

    def setUp(self):
        self.resident = User.objects.create_user(
            username="permission_resident",
            email="permission_resident@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.manager = User.objects.create_user(
            username="permission_manager",
            email="permission_manager@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type="WASHING_MACHINE",
            location="Pritličje",
            capacity=1,
        )

        self.url = "/api/resources/"
        self.detail_url = f"/api/resources/{self.resource.id}/"

        self.resource_data = {
            "name": "Nov pralni stroj",
            "resource_type": "WASHING_MACHINE",
            "location": "Prvo nadstropje",
            "capacity": 1,
            "is_active": True,
        }

    def test_anonymous_user_cannot_view_resources(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_resident_can_view_resources(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_resident_cannot_create_resource(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.post(
            self.url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_resident_cannot_update_resource(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.put(
            self.detail_url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_resident_cannot_delete_resource(self):
        self.client.force_authenticate(user=self.resident)

        response = self.client.delete(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_manager_can_create_resource(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(
            self.url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        # Preverimo naslov ustvarjenega vira
        self.assertEqual(
            response["Location"],
            f"http://testserver/api/resources/{response.data['id']}/",
        )

    def test_manager_can_update_resource(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.put(
            self.detail_url, self.resource_data, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_manager_can_delete_resource(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.delete(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)


    def test_anonymous_user_cannot_view_resource_detail(self):
        response = self.client.get(self.detail_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_anonymous_user_cannot_view_availability(self):
        selected_date = timezone.localdate() + timedelta(days=1)
        url = (
            f"{self.detail_url}availability/"
            f"?date={selected_date.isoformat()}"
        )

        response = self.client.get(url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_anonymous_user_cannot_create_resource(self):
        response = self.client.post(
            self.url, self.resource_data, format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_manager_can_view_resources(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )


class ReservationAPICreationTests(APITestCase):

    def setUp(self):
        # Ustvarimo dva stanovalca in upravitelja
        self.resident = User.objects.create_user(
            username="creation_resident",
            email="creation_resident@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.other_resident = User.objects.create_user(
            username="creation_other",
            email="creation_other@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.manager = User.objects.create_user(
            username="creation_manager",
            email="creation_manager@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        # Ustvarimo vir s kapaciteto ena
        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type=Resource.ResourceType.WASHING_MACHINE,
            location="Pritličje",
            capacity=1,
        )

        # Pripravimo veljaven termin v prihodnosti
        self.start = (
            timezone.now() + timedelta(days=2)
        ).replace(minute=0, second=0, microsecond=0)

        self.url = "/api/reservations/"

        self.reservation_data = {
            "resource": self.resource.id,
            "start": self.start.isoformat(),
        }

        self.client.force_authenticate(user=self.resident)

    def test_resident_can_create_reservation(self):
        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_201_CREATED
        )

        reservation = Reservation.objects.get(
            pk=response.data["id"]
        )

        self.assertEqual(reservation.user, self.resident)
        self.assertEqual(reservation.resource, self.resource)
        self.assertEqual(reservation.start, self.start)
        self.assertEqual(
            reservation.end, self.start + timedelta(hours=1)
        )
        self.assertEqual(
            reservation.status, Reservation.Status.ACTIVE
        )

        # Preverimo naslov ustvarjene rezervacije
        self.assertEqual(
            response["Location"],
            f"http://testserver/api/reservations/{response.data['id']}/",
        )

    def test_resident_cannot_reserve_in_past(self):
        self.reservation_data["start"] = (
            self.start - timedelta(days=3)
        ).isoformat()

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )
        self.assertFalse(Reservation.objects.exists())

    def test_reservation_must_start_on_full_hour(self):
        self.reservation_data["start"] = (
            self.start + timedelta(minutes=30)
        ).isoformat()

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_resident_cannot_reserve_full_resource(self):
        Reservation.objects.create(
            user=self.other_resident,
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
        )

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_resident_cannot_create_duplicate_reservation(self):
        # Povečamo kapaciteto, da zavrnitev ni posledica zasedenosti
        self.resource.capacity = 2
        self.resource.save()

        Reservation.objects.create(
            user=self.resident,
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
        )

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_resident_cannot_reserve_during_maintenance(self):
        Maintenance.objects.create(
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
            description="Popravilo pralnega stroja",
        )

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_resident_cannot_reserve_inactive_resource(self):
        self.resource.is_active = False
        self.resource.save()

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_manager_cannot_create_reservation(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_403_FORBIDDEN
        )

    def test_anonymous_user_cannot_create_reservation(self):
        self.client.force_authenticate(user=None)

        response = self.client.post(
            self.url, self.reservation_data, format="json"
        )

        self.assertEqual(
            response.status_code, status.HTTP_401_UNAUTHORIZED
        )


class ReservationAPIUpdateTests(APITestCase):

    def setUp(self):
        # Ustvarimo uporabnike
        self.resident = User.objects.create_user(
            username="update_resident",
            email="update_resident@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.other_resident = User.objects.create_user(
            username="update_other",
            email="update_other@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.manager = User.objects.create_user(
            username="update_manager",
            email="update_manager@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        # Ustvarimo dva vira
        self.resource = Resource.objects.create(
            name="Pralni stroj 1",
            resource_type=Resource.ResourceType.WASHING_MACHINE,
            location="Pritličje",
            capacity=1,
        )

        self.other_resource = Resource.objects.create(
            name="Pralni stroj 2",
            resource_type=Resource.ResourceType.WASHING_MACHINE,
            location="Pritličje",
            capacity=1,
        )

        # Pripravimo prvotni in novi termin
        self.start = (
            timezone.now() + timedelta(days=2)
        ).replace(minute=0, second=0, microsecond=0)

        self.new_start = self.start + timedelta(hours=2)

        # Ustvarimo obstoječo rezervacijo
        self.reservation = Reservation.objects.create(
            user=self.resident,
            resource=self.resource,
            start=self.start,
            end=self.start + timedelta(hours=1),
        )

        self.url = f"/api/reservations/{self.reservation.id}/"

        self.client.force_authenticate(user=self.resident)

    def test_resident_can_change_reservation_start(self):
        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.reservation.refresh_from_db()

        self.assertEqual(self.reservation.start, self.new_start)
        self.assertEqual(
            self.reservation.end,
            self.new_start + timedelta(hours=1),
        )
        self.assertEqual(self.reservation.resource, self.resource)

    def test_resident_can_change_reservation_resource(self):
        response = self.client.patch(
            self.url,
            {"resource": self.other_resource.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.resource, self.other_resource
        )
        self.assertEqual(self.reservation.start, self.start)

    def test_resident_can_fully_update_reservation(self):
        response = self.client.put(
            self.url,
            {
                "resource": self.other_resource.id,
                "start": self.new_start.isoformat(),
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.reservation.refresh_from_db()

        self.assertEqual(
            self.reservation.resource, self.other_resource
        )
        self.assertEqual(self.reservation.start, self.new_start)
        self.assertEqual(
            self.reservation.end,
            self.new_start + timedelta(hours=1),
        )
        self.assertEqual(self.reservation.user, self.resident)
        self.assertEqual(
            self.reservation.status, Reservation.Status.ACTIVE
        )

    def test_reservation_does_not_block_its_own_slot(self):
        response = self.client.patch(
            self.url,
            {"start": self.start.isoformat()},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_resident_cannot_update_other_reservation(self):
        self.client.force_authenticate(user=self.other_resident)

        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(
            response.status_code, status.HTTP_404_NOT_FOUND
        )

    def test_manager_can_update_residents_reservation(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.reservation.refresh_from_db()

        self.assertEqual(self.reservation.start, self.new_start)
        self.assertEqual(self.reservation.user, self.resident)

    def test_resident_cannot_move_reservation_to_full_slot(self):
        # Drugi stanovalec zasede novi termin
        Reservation.objects.create(
            user=self.other_resident,
            resource=self.resource,
            start=self.new_start,
            end=self.new_start + timedelta(hours=1),
        )

        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

        # Prvotna rezervacija mora ostati nespremenjena
        self.reservation.refresh_from_db()

        self.assertEqual(self.reservation.start, self.start)
        self.assertEqual(
            self.reservation.end,
            self.start + timedelta(hours=1),
        )
        self.assertEqual(self.reservation.resource, self.resource)
        self.assertEqual(
            self.reservation.status, Reservation.Status.ACTIVE
        )

    def test_resident_cannot_move_reservation_to_past(self):
        past_start = self.start - timedelta(days=3)

        response = self.client.patch(
            self.url,
            {"start": past_start.isoformat()},
            format="json",
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_resident_cannot_move_reservation_to_maintenance(self):
        Maintenance.objects.create(
            resource=self.resource,
            start=self.new_start,
            end=self.new_start + timedelta(hours=1),
            description="Popravilo pralnega stroja",
        )

        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_resident_cannot_update_cancelled_reservation(self):
        self.reservation.status = Reservation.Status.CANCELLED
        self.reservation.save()

        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_resident_cannot_update_started_reservation(self):
        past_start = timezone.now() - timedelta(minutes=30)

        self.reservation.start = past_start
        self.reservation.end = past_start + timedelta(hours=1)
        self.reservation.save()

        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(
            response.status_code, status.HTTP_400_BAD_REQUEST
        )

    def test_anonymous_user_cannot_update_reservation(self):
        self.client.force_authenticate(user=None)

        response = self.client.patch(
            self.url,
            {"start": self.new_start.isoformat()},
            format="json",
        )

        self.assertEqual(
            response.status_code, status.HTTP_401_UNAUTHORIZED
        )

class ReservationTimezoneTests(APITestCase):

    def setUp(self):
        self.resident = User.objects.create_user(
            username="timezone_resident",
            email="timezone_resident@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.resource = Resource.objects.create(
            name="Pralni stroj",
            resource_type=Resource.ResourceType.WASHING_MACHINE,
            location="Pritličje",
            capacity=1,
        )

        self.client.force_authenticate(user=self.resident)

        self.availability_url = (
            f"/api/resources/{self.resource.id}/availability/"
        )

        self.reservation_url = "/api/reservations/"

        # Fiksiramo trenutni čas, da testi niso odvisni
        # od dejanskega datuma izvajanja
        self.fixed_now = datetime(
            2027, 1, 1, tzinfo=dt_timezone.utc
        )

    def test_normal_day_has_24_slots(self):
        response = self.client.get(
            self.availability_url,
            {"date": "2027-02-15"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["slots"]), 24)

    def test_spring_transition_has_23_slots(self):
        response = self.client.get(
            self.availability_url,
            {"date": "2027-03-28"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["slots"]), 23)

        # Ob premiku ure termin ob 02:00 ne obstaja
        hours = [
            datetime.fromisoformat(slot["start"]).hour
            for slot in response.data["slots"]
        ]

        self.assertNotIn(2, hours)

    def test_autumn_transition_has_25_slots(self):
        response = self.client.get(
            self.availability_url,
            {"date": "2027-10-31"},
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["slots"]), 25)

        # Ob premiku ure obstajata dva termina ob 02:00
        starts = [
            datetime.fromisoformat(slot["start"])
            for slot in response.data["slots"]
        ]

        repeated_hours = [
            start for start in starts if start.hour == 2
        ]

        self.assertEqual(len(repeated_hours), 2)
        self.assertNotEqual(
            repeated_hours[0].utcoffset(),
            repeated_hours[1].utcoffset(),
        )

    def test_spring_reservation_lasts_one_hour(self):
        with patch(
            "reservations.services.timezone.now",
            return_value=self.fixed_now,
        ):
            response = self.client.post(
                self.reservation_url,
                {
                    "resource": self.resource.id,
                    "start": "2027-03-28T01:00:00+01:00",
                },
                format="json",
            )

        self.assertEqual(
            response.status_code, status.HTTP_201_CREATED
        )

        reservation = Reservation.objects.get(
            pk=response.data["id"]
        )

        self.assertEqual(
            reservation.end - reservation.start,
            timedelta(hours=1),
        )

    def test_autumn_reservation_lasts_one_hour(self):
        with patch(
            "reservations.services.timezone.now",
            return_value=self.fixed_now,
        ):
            response = self.client.post(
                self.reservation_url,
                {
                    "resource": self.resource.id,
                    "start": "2027-10-31T02:00:00+02:00",
                },
                format="json",
            )

        self.assertEqual(
            response.status_code, status.HTTP_201_CREATED
        )

        reservation = Reservation.objects.get(
            pk=response.data["id"]
        )

        self.assertEqual(
            reservation.end - reservation.start,
            timedelta(hours=1),
        )

    def test_web_form_returns_aware_datetime(self):
        form = ReservationForm(
            data={"date": "2027-02-15", "hour": "10"}
        )

        self.assertTrue(form.is_valid())
        self.assertTrue(
            timezone.is_aware(form.cleaned_data["start"])
        )

        self.assertEqual(
            form.cleaned_data["start"].utcoffset(),
            timedelta(hours=1),
        )

    def test_web_form_rejects_invalid_transition_hours(self):
        # Preverimo neobstoječo in dvoumno lokalno uro
        for selected_date in ["2027-03-28", "2027-10-31"]:
            with self.subTest(date=selected_date):
                form = ReservationForm(
                    data={"date": selected_date, "hour": "2"}
                )

                self.assertFalse(form.is_valid())

class CurrentUserAPITests(APITestCase):

    def setUp(self):
        self.resident = User.objects.create_user(
            username="resident_me",
            email="resident_me@test.si",
            password="Test123!",
            role=User.Role.RESIDENT,
        )

        self.manager = User.objects.create_user(
            username="manager_me",
            email="manager_me@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        self.url = "/api/me/"

    def test_resident_can_get_current_user(self):
        # Prijavimo se kot stanovalec
        self.client.force_authenticate(user=self.resident)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code, status.HTTP_200_OK
        )

        self.assertEqual(response.data, {
            "id": self.resident.id,
            "username": self.resident.username,
            "role": "RESIDENT",
        })

    def test_manager_can_get_current_user(self):
        # Prijavimo se kot upravitelj
        self.client.force_authenticate(user=self.manager)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code, status.HTTP_200_OK
        )

        self.assertEqual(response.data, {
            "id": self.manager.id,
            "username": self.manager.username,
            "role": "MANAGER",
        })

    def test_anonymous_user_cannot_get_current_user(self):
        # Dostop brez prijave mora biti zavrnjen
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

class ResourceCapacityValidationTests(APITestCase):

    def setUp(self):
        self.manager = User.objects.create_user(
            username="capacity_manager",
            email="capacity_manager@test.si",
            password="Test123!",
            role=User.Role.MANAGER,
        )

        self.client.force_authenticate(user=self.manager)

        self.resource = Resource.objects.create(
            name="Fitnes",
            resource_type=Resource.ResourceType.GYM,
            location="Pritličje",
            capacity=10,
        )

    def test_create_resource_with_invalid_capacity(self):
        # Preverimo zavrnitev neveljavnih kapacitet
        for capacity in [0, -1, 2147483648]:
            with self.subTest(capacity=capacity):
                response = self.client.post(
                    "/api/resources/",
                    {
                        "name": "Nov fitnes",
                        "resource_type": "GYM",
                        "location": "Klet",
                        "capacity": capacity,
                        "is_active": True,
                    },
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_400_BAD_REQUEST,
                )

                self.assertIn("capacity", response.data)

        # Preverimo, da neveljaven vir ni bil ustvarjen
        self.assertEqual(Resource.objects.count(), 1)

    def test_update_resource_with_invalid_capacity(self):
        # Preverimo zavrnitev neveljavnih kapacitet
        for capacity in [0, -1, 2147483648]:
            with self.subTest(capacity=capacity):
                response = self.client.patch(
                    f"/api/resources/{self.resource.id}/",
                    {"capacity": capacity},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_400_BAD_REQUEST,
                )

                self.assertIn("capacity", response.data)

                # Preverimo, da je prvotna kapaciteta ohranjena
                self.resource.refresh_from_db()
                self.assertEqual(self.resource.capacity, 10)