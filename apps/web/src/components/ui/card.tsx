import type { ComponentChildren } from "preact";

interface CardProps {
  title?: string;
  children: ComponentChildren;
  class?: string;
}

export function Card({ title, children, class: className = "" }: CardProps) {
  return (
    <div class={`card ${className}`}>
      {title && <h3 class="card-title">{title}</h3>}
      <div class="card-body">{children}</div>
    </div>
  );
}
