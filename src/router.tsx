import { createBrowserRouter } from "react-router-dom"

import App from "@/App"
import Home from "@/routes/home"
import RouteError from "@/routes/route-error"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "map",
        lazy: async () => {
          const { default: MapRoute } = await import("@/routes/map")
          return { Component: MapRoute }
        },
      },
      {
        path: "report",
        lazy: async () => {
          const { default: Report } = await import("@/routes/report")
          return { Component: Report }
        },
      },
      {
        path: "schedules",
        lazy: async () => {
          const { default: Schedules } = await import("@/routes/schedules")
          return { Component: Schedules }
        },
      },
      {
        path: "schedules/:id",
        lazy: async () => {
          const { default: ScheduleDetail } = await import("@/routes/schedule-detail")
          return { Component: ScheduleDetail }
        },
      },
      {
        path: "boba",
        lazy: async () => {
          const { default: Boba } = await import("@/routes/boba")
          return { Component: Boba }
        },
      },
      {
        path: "about",
        lazy: async () => {
          const { default: About } = await import("@/routes/about")
          return { Component: About }
        },
      },
      {
        path: "*",
        element: <RouteError />,
      },
    ],
  },
])
