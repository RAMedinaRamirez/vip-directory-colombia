import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import Encabezado from "@/components/Encabezado";
import Pie from "@/components/Pie";
import AvisoEdad from "@/components/AvisoEdad";
import Inicio from "@/app/(directorio)/VistaInicio";
import Directorio from "@/app/(directorio)/buscar/Directorio";
import VistaPerfil from "@/app/(directorio)/modelos/[slug]/VistaPerfil";
import Registro from "@/app/(directorio)/registro/Registro";
import Planes from "@/app/(directorio)/planes/Planes";
import Panel from "@/app/(directorio)/ingresar/Panel";
import AdminPagos from "@/app/(directorio)/admin/(privado)/pagos/AdminPagos";
import LayoutAdmin from "@/app/(directorio)/admin/layout";
import Ayuda from "@/app/(directorio)/ayuda/page";
import Terminos from "@/app/(directorio)/terminos/page";
import Cookies from "@/app/(directorio)/cookies/page";
import Privacidad from "@/app/(directorio)/privacidad/page";
import NoEncontradoPagina from "@/app/(directorio)/not-found";
import { buscarCiudad } from "@/data/colombia";
import { buscarPerfil } from "@/data/perfiles";
import { iniciar, useRuta } from "./router";

const titulos: Record<string, string> = {
  "/buscar": "Directorio", "/registro": "Publicar perfil", "/planes": "Planes", "/ingresar": "Panel de modelos",
  "/admin/pagos": "Pagos · Administración", "/ayuda": "Ayuda y soporte", "/terminos": "Términos y condiciones", "/privacidad": "Política de privacidad", "/cookies": "Política de cookies",
};

function Pagina({ path }: { path: string }) {
  if (path === "/") return <Inicio />;
  if (path === "/buscar") return <Directorio />;
  if (path === "/registro") return <Registro />;
  if (path === "/planes") return <Planes />;
  if (path === "/ingresar") return <Panel />;
  if (path === "/admin/pagos") return <LayoutAdmin><AdminPagos /></LayoutAdmin>;
  if (path === "/ayuda") return <Ayuda />;
  if (path === "/terminos") return <Terminos />;
  if (path === "/privacidad") return <Privacidad />;
  if (path === "/cookies") return <Cookies />;
  if (path.startsWith("/modelos/")) {
    const p = buscarPerfil(path.slice(9));
    return p ? <VistaPerfil p={p} /> : <NoEncontradoPagina />;
  }
  if (path.startsWith("/colombia/")) {
    const c = buscarCiudad(path.slice(10));
    return c ? <Directorio ciudadFija={{ nombre: c.nombre, departamento: c.departamento }} /> : <NoEncontradoPagina />;
  }
  return <NoEncontradoPagina />;
}

function App() {
  const ruta = useRuta();
  const p = ruta.path.startsWith("/modelos/") ? buscarPerfil(ruta.path.slice(9)) : null;
  const c = ruta.path.startsWith("/colombia/") ? buscarCiudad(ruta.path.slice(10)) : null;
  const t = p ? `${p.nombre}, ${p.ciudad}` : c ? `Perfiles en ${c.nombre}` : titulos[ruta.path];
  useEffect(() => {
    document.title = t ? `${t} · VIP Directory Colombia` : "VIP Directory Colombia";
  }, [t]);
  return (
    <div className="flex min-h-screen flex-col bg-onix text-marfil">
      <Encabezado />
      <main className="flex-1">
        <Pagina key={ruta.path + ruta.search} path={ruta.path} />
      </main>
      <Pie />
      <AvisoEdad />
    </div>
  );
}

iniciar();
createRoot(document.getElementById("app")!).render(<App />);
