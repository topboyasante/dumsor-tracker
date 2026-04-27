import { useEffect, useState } from "react"

export type GeolocationState =
  | { status: "loading" }
  | { status: "success"; lat: number; lng: number }
  | { status: "error"; message: string }

export function useGeolocation(): GeolocationState {
  const [state, setState] = useState<GeolocationState>({ status: "loading" })

  useEffect(() => {
    if (!navigator.geolocation) {
      setState({ status: "error", message: "Geolocation not supported" })
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setState({
          status: "success",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }),
      (err) => setState({ status: "error", message: err.message }),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 }
    )
  }, [])

  return state
}
