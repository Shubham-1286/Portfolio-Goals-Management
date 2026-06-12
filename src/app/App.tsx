import { RouterProvider } from 'react-router';
import { AppProvider } from './context/AppContext';
import { router } from './routes';
import Notifications from './components/Notifications';

export default function App() {
  return (
    <AppProvider>
      <RouterProvider router={router} />
      <Notifications />
    </AppProvider>
  );
}
