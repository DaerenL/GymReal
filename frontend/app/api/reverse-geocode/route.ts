import { NextResponse } from "next/server"

const DEFAULT_USER_AGENT = "GymReal/1.0 (contact@gymreal.app)"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const lat = searchParams.get("lat")
  const lon = searchParams.get("lon")

  if (!lat || !lon) {
    return NextResponse.json({ error: "Missing latitude or longitude" }, { status: 400 })
  }

  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
      lat,
    )}&lon=${encodeURIComponent(lon)}&zoom=16&addressdetails=1`

    const response = await fetch(nominatimUrl, {
      headers: {
        "User-Agent": process.env.NOMINATIM_USER_AGENT || DEFAULT_USER_AGENT,
      },
      cache: "no-store",
    })

    if (!response.ok) {
      throw new Error(`Nominatim error (${response.status})`)
    }

    const data = await response.json()

    const address = data.address || {}
    const place =
      address.amenity ||
      address.road ||
      address.neighbourhood ||
      address.suburb ||
      address.hamlet ||
      address.village ||
      address.town ||
      address.city
    const locality =
      address.city ||
      address.town ||
      address.village ||
      address.county ||
      address.state ||
      address.country

    const friendlyName =
      place && locality && place !== locality
        ? `${place}, ${locality}`
        : place || locality || data.display_name || null

    return NextResponse.json(
      {
        name: friendlyName,
        address,
        raw: data.display_name || null,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("Reverse geocoding failed:", error)
    return NextResponse.json({ error: "Failed to fetch location name" }, { status: 500 })
  }
}


