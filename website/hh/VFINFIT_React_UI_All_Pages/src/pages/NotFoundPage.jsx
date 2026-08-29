import React from "react";
import {Link} from "react-router-dom";
import Logo from "../components/Logo";
export default function NotFoundPage(){return <div className="notfound"><Logo/><div className="nf-number">404</div><h1>Page Not Found</h1><p>Oops! The page you're looking for doesn't exist.</p><Link className="primary-btn" to="/">Go Home</Link></div>}