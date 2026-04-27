import { createBrowserRouter } from "react-router-dom"

import App from "@/App"
import Home from "@/routes/home"
import MapRoute from "@/routes/map"
import Report from "@/routes/report"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "map",
        element: <MapRoute />,
      },
      {
        path: "report",
        element: <Report />,
      },
    ],
  },
])
