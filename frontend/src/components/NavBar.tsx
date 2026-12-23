import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import styles from "./NavBar.module.css";

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export default function NavBar() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <nav aria-label="Main">
          <ul className={styles.list}>
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={styles.link}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
