import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { RootLayout } from "./layouts/RootLayout";
import { LandingPage } from "./pages/LandingPage";
import { BrowsePage } from "./pages/BrowsePage";
import { PlaceDetailPage } from "./pages/PlaceDetailPage";
import { LabelPage } from "./pages/LabelPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  // The scorer used to live here, and the link is out in the world.
  { path: "/try", element: <Navigate to="/" replace /> },
  {
    element: <RootLayout />,
    children: [
      { path: "/browse", element: <BrowsePage /> },
      { path: "/label", element: <LabelPage /> },
      { path: "/place/:id", element: <PlaceDetailPage /> },
    ],
  },
], { basename: import.meta.env.BASE_URL });

export default function App() {
  return <RouterProvider router={router} />;
}
