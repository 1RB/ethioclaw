"use client";

import { useEffect } from "react";
import { bindPress } from "./bind-press";

/** Shows on every `press` control that a finger or mouse is down on it. One per page. */
export function PressFeedback() {
  useEffect(() => bindPress(document), []);
  return null;
}
