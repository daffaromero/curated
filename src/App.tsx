import { createBrowserRouter, RouterProvider } from "react-router";
import { RootLayout } from "./layouts/RootLayout";
import { LandingPage } from "./pages/LandingPage";
import { BrowsePage } from "./pages/BrowsePage";
import { PlaceDetailPage } from "./pages/PlaceDetailPage";
import { TryPage } from "./pages/TryPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    element: <RootLayout />,
    children: [
      { path: "/browse", element: <BrowsePage /> },
      { path: "/try", element: <TryPage /> },
      { path: "/place/:id", element: <PlaceDetailPage /> },
    ],
  },
], { basename: import.meta.env.BASE_URL });

export default function App() {
  return <RouterProvider router={router} />;
}
