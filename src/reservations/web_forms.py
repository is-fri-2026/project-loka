from datetime import datetime, time

from django import forms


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
            cleaned_data["start"] = datetime.combine(
                date,
                time(hour=int(hour)),
            )

        return cleaned_data