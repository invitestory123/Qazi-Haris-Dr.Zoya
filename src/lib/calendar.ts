import { wedding } from "@/lib/wedding";

function toICSDate(iso: string) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export function getGoogleCalendarUrl() {
  const start = toICSDate(wedding.dateISO);
  const end = toICSDate(wedding.endISO);
  const title = `${wedding.groom.fullName} & ${wedding.bride.fullName} — ${wedding.eventTitle}`;
  const details = `${wedding.hosts.names} request the honour of your presence on the auspicious occasion of the ${wedding.eventTitle} of their beloved son ${wedding.groom.fullName} with ${wedding.bride.fullName}.\n\nDate: ${wedding.dateLabel}\nTime: ${wedding.timeLabel}\nVenue: ${wedding.venue.name}, ${wedding.venue.address}\nDirections: ${wedding.venue.mapsUrl}\nContact: ${wedding.contact.phones.join(", ")}`;
  const location = `${wedding.venue.name}, ${wedding.venue.address}`;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${end}`,
    details: details,
    location: location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function openGoogleCalendar() {
  if (typeof window !== "undefined") {
    window.open(getGoogleCalendarUrl(), "_blank", "noopener,noreferrer");
  }
}

/** Builds and downloads an .ics file for the Dawat-e-Walima. */
export function downloadInvite() {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dawat-e-Walima Invitation//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@walima-invitation`,
    `DTSTAMP:${toICSDate(new Date().toISOString())}`,
    `DTSTART:${toICSDate(wedding.dateISO)}`,
    `DTEND:${toICSDate(wedding.endISO)}`,
    `SUMMARY:${wedding.groom.fullName} & ${wedding.bride.fullName} — ${wedding.eventTitle}`,
    `LOCATION:${wedding.venue.name}\\, ${wedding.venue.address}`,
    `DESCRIPTION:${wedding.hosts.names} invite you to the ${wedding.eventTitle} of ${wedding.groom.fullName} & ${wedding.bride.fullName}. Contact: ${wedding.contact.phones.join(", ")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "dawat-e-walima-invitation.ics";
  a.click();
  URL.revokeObjectURL(url);
}
