import { NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarDays, Users, LogOut } from "lucide-react";
import { useAuth } from "../auth";

export function Brand() {
  return (
    <div className="brand">
      <img src="/icons/icon.svg" width="36" alt="" />
      ShiftSync
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  return (
    <div className="app">
      <header>
        <div className="topbar">
          <Brand />
          <nav>
            <NavLink to="/me">
              <CalendarDays />
              Расписание
            </NavLink>
            <NavLink
              to="/"
              className={
                pathname === "/" || pathname.startsWith("/groups")
                  ? "active"
                  : ""
              }
            >
              <Users />
              Группы
            </NavLink>
          </nav>
          <div className="row profile">
            <b>{user.displayName[0]}</b>
            <span>{user.displayName}</span>
            <button
              className="link"
              aria-label="Выйти"
              title="Выйти"
              onClick={logout}
            >
              <LogOut />
            </button>
          </div>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
