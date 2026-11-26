import React from "react";
import PropTypes from "prop-types";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import styles from "./RoleBasedRoute.module.css";

const ROLE_LABELS = {
  entrepreneur: "founders",
  student: "students",
  investor: "investors",
};

const describeRoles = (roles = []) => {
  const names = roles.map((r) => ROLE_LABELS[r] || r);
  if (names.length === 0) return "another kind of account";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

const RoleBasedRoute = ({ children, allowedRoles }) => {
  useDarkSurface();
  const navigate = useNavigate();
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className={styles.screen} role="status" aria-live="polite">
        <div className={styles.spinner} aria-hidden="true" />
        <p className={styles.body}>Loading</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user?.role)) {
    return (
      <div className={styles.screen}>
        <h1 className={styles.title}>This page isn&apos;t for your account</h1>
        <p className={styles.body}>
          It&apos;s open to {describeRoles(allowedRoles)}. You can change what
          you use StartLnk for in account settings.
        </p>
        <div className={styles.actions}>
          <Button onClick={() => navigate(-1)}>Go back</Button>
          <Button to="/dashboard" variant="secondary">
            Your dashboard
          </Button>
        </div>
      </div>
    );
  }

  return children;
};

RoleBasedRoute.propTypes = {
  children: PropTypes.node,
  allowedRoles: PropTypes.arrayOf(PropTypes.string).isRequired,
};

export default RoleBasedRoute;
