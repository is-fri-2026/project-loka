from datetime import datetime, time

from django import forms
from django.forms.utils import from_current_timezone


class ReservationForm(forms.Form):
    date = forms.DateField(
        label="Datum rezervacije",
        widget=forms.DateInput(
            attrs={"type": "date"}
        ),
    )

    hour = forms.ChoiceField(
        label="Začetek termina",
        choices=[
            (str(hour), f"{hour:02d}:00")
            for hour in range(24)
        ],
    )

    def clean(self):
        cleaned_data = super().clean()

        date = cleaned_data.get("date")
        hour = cleaned_data.get("hour")

        if date is not None and hour is not None:
            start = datetime.combine(
                date,
                time(hour=int(hour)),
            )

            # Pretvorimo lokalni čas v čas z informacijo o časovnem pasu in preverimo veljavnost termina
            cleaned_data["start"] = from_current_timezone(start)

        return cleaned_data