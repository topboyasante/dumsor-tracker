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
        path: "*",
        element: <RouteError />,
      },
    ],
  },
])
