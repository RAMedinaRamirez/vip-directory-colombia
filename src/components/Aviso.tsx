function Aviso({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-16 text-center">
      <h1 className="font-display text-5xl">{titulo}</h1>
      <div className="mt-5 text-lg leading-relaxed text-niebla">{children}</div>
    </div>
  );
}
export default Aviso;
