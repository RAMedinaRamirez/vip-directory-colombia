export const metadata = { title: "Administración", robots: { index: false, follow: false } };

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-7xl px-5 pt-8">{children}</div>;
}
