"use client";

export default function ProjectError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container" role="alert">
      <h1>Something went wrong</h1>
      <p>We couldn&apos;t load this project. Please try again.</p>
      <button type="button" onClick={() => reset()}>
        Try again
      </button>
    </div>
  );
}
