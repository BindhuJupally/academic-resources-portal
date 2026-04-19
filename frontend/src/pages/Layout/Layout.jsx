import { Outlet } from 'react-router-dom';
import './Layout.css';
import Header from './Header';

function Layout() {
  return (
    <div className="layout">
      <Header />

      <div className="wrapper">
        <Outlet />
      </div>
    </div>
  );
}

export default Layout;
