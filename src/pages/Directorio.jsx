import { useMemo, useState } from "react";
import { useDirectorioTutores } from "../hooks/useTutores";
import { useAutenticacion } from "../hooks/useAutenticacion";
import { useConsultaValoraciones } from "../hooks/useValoraciones";
import { rutasValoraciones } from "../services/valoracionesService";
import { rutaResenasTutor } from "../utils/valoraciones";
import { Link, useSearchParams } from "react-router-dom";

import Header from "../components/Header";
import Footer from "../components/Footer";
import TarjetaTutor from "../components/TarjetaTutor";
import FiltrosSidebar from "../components/FiltrosSidebar";
import FiltrosActivos from "../components/FiltrosActivos";
import Paginacion from "../components/Paginacion";
import EstadoVacio from "../components/EstadoVacio";
import EsqueletoCarga from "../components/EsqueletoCarga";
import EstrellasRating from "../components/EstrellasRating";
import "../styles/directorio.css";

const POR_PAGINA = 8;

const FILTROS_VACIOS = {
  busqueda: "",
  carrera: "",
  curso: "",
  modalidad: "",
  dia: "",
};

function nombreCompleto(tutor) {
  return `${tutor.nombres ?? ""} ${tutor.apellidos ?? ""}`.trim();
}

function Directorio() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { token, rol, cargando: cargandoAcceso } = useAutenticacion();

  const seccionDirectorio = searchParams.get("vista") === "ranking" ? "ranking" : "todos";
  const [cursoRanking, setCursoRanking] = useState("MA101");
  const [carreraRanking, setCarreraRanking] = useState("");
  const [orden, setOrden] = useState("promedio");
  const filtrosIniciales = {
    busqueda: searchParams.get("busqueda") || "",
    carrera: searchParams.get("carrera") || "",
    curso: searchParams.get("curso") || "",
    modalidad: searchParams.get("modalidad") || "",
    dia: searchParams.get("dia") || "",
  };
  const [filtrosBorrador, setFiltrosBorrador] = useState(filtrosIniciales);
  const [filtrosAplicados, setFiltrosAplicados] = useState(filtrosIniciales);
  const [pagina, setPagina] = useState(1);

  const {
    items: tutoresPagina,
    paginacion,
    opciones: opcionesDirectorio,
    cargando: cargandoDirectorio,
    error: errorDirectorio,
  } = useDirectorioTutores({
    ...filtrosAplicados,
    orden,
    page: pagina,
    limit: POR_PAGINA,
    habilitado: seccionDirectorio === "todos",
  });

  const {
    opciones: opcionesRanking,
    error: errorFiltrosRanking,
  } = useDirectorioTutores({
    limit: 1,
    habilitado: seccionDirectorio === "ranking",
  });

  const opciones =
    seccionDirectorio === "ranking" ? opcionesRanking : opcionesDirectorio;
  const puedeVerRanking = Boolean(token && rol === "estudiante");
  const ranking = useConsultaValoraciones(
    seccionDirectorio === "ranking" && puedeVerRanking && cursoRanking
      ? rutasValoraciones.ranking(cursoRanking, carreraRanking)
      : null,
    token,
  );
  const tutoresRanking = ranking.datos ?? [];

  function cambiarSeccion(seccion) {
    const nuevosParametros = new URLSearchParams(searchParams);
    if (seccion === "ranking") {
      nuevosParametros.set("vista", "ranking");
    } else {
      nuevosParametros.delete("vista");
    }
    setSearchParams(nuevosParametros, { replace: true });
  }

  const totalResultados = paginacion?.total ?? 0;
  const totalPaginas = paginacion?.totalPaginas ?? 0;
  const paginaValida =
    totalPaginas > 0 ? Math.min(Math.max(1, pagina), totalPaginas) : 1;

  function handleOrden(e) {
    setOrden(e.target.value);
    setPagina(1);
  }

  function aplicarFiltros() {
    setFiltrosAplicados({ ...filtrosBorrador });
    setPagina(1);
  }

  function limpiarTodo() {
    setFiltrosBorrador({ ...FILTROS_VACIOS });
    setFiltrosAplicados({ ...FILTROS_VACIOS });
    setPagina(1);

    const nuevosParametros = new URLSearchParams(searchParams);
    ["busqueda", "carrera", "curso", "modalidad", "dia"].forEach((clave) =>
      nuevosParametros.delete(clave)
    );
    setSearchParams(nuevosParametros, { replace: true });
  }

  function quitarFiltro(campo) {
    const nuevosFiltros = {
      ...filtrosAplicados,
      [campo]: "",
    };

    setFiltrosAplicados(nuevosFiltros);
    setFiltrosBorrador(nuevosFiltros);
    setPagina(1);

    if (searchParams.has(campo)) {
      const nuevosParametros = new URLSearchParams(searchParams);
      nuevosParametros.delete(campo);
      setSearchParams(nuevosParametros, { replace: true });
    }
  }

  const subtituloResultados = useMemo(() => {
    const partes = [];
    if (filtrosAplicados.busqueda?.trim()) {
      partes.push(`búsqueda "${filtrosAplicados.busqueda.trim()}"`);
    }
    if (filtrosAplicados.curso) {
      const cursoObj = opciones.cursos.find(
        (c) => c.codigo === filtrosAplicados.curso
      );
      partes.push(
        cursoObj
          ? `${cursoObj.codigo} ${cursoObj.nombre}`
          : filtrosAplicados.curso
      );
    }
    if (filtrosAplicados.carrera) {
      partes.push(`carrera ${filtrosAplicados.carrera}`);
    }
    if (filtrosAplicados.modalidad) {
      partes.push(`modalidad ${filtrosAplicados.modalidad}`);
    }
    if (filtrosAplicados.dia) {
      partes.push(filtrosAplicados.dia);
    }

    const textoTutores = `${totalResultados} ${
      totalResultados === 1 ? "tutor encontrado" : "tutores encontrados"
    }`;

    if (partes.length === 0) {
      return `${textoTutores} en total`;
    }

    return `${textoTutores} para ${partes.join(", ")}`;
  }, [filtrosAplicados, totalResultados, opciones.cursos]);

  return (
    <div className="directorio-page-wrapper">
      <Header />

      <main className="directorio-layout">
        <nav
          className="directorio-secciones"
          aria-label="Secciones del directorio"
        >
          <button
            type="button"
            className={`directorio-secciones__tab ${
              seccionDirectorio === "todos"
                ? "directorio-secciones__tab--activa"
                : ""
            }`}
            aria-current={seccionDirectorio === "todos" ? "page" : undefined}
            onClick={() => cambiarSeccion("todos")}
          >
            Todos los tutores
          </button>
          <button
            type="button"
            className={`directorio-secciones__tab ${
              seccionDirectorio === "ranking"
                ? "directorio-secciones__tab--activa"
                : ""
            }`}
            aria-current={seccionDirectorio === "ranking" ? "page" : undefined}
            onClick={() => cambiarSeccion("ranking")}
          >
            Ranking por curso
          </button>
        </nav>

        {seccionDirectorio === "todos" ? (
          <div className="directorio-layout__grid">
            <aside className="directorio-layout__sidebar">
              <FiltrosSidebar
                filtros={filtrosBorrador}
                opciones={opciones}
                onChange={setFiltrosBorrador}
                onAplicar={aplicarFiltros}
                onLimpiar={limpiarTodo}
              />
            </aside>

            <section
              className="directorio-layout__principal"
              aria-label="Resultados de tutores"
            >
              <div className="directorio-encabezado-seccion">
                <div className="directorio-encabezado-seccion__textos">
                  <h1 className="directorio-encabezado-seccion__titulo">
                    Directorio de tutores
                  </h1>
                  <p className="directorio-encabezado-seccion__subtitulo">
                    {cargandoDirectorio
                      ? "Buscando tutores disponibles..."
                      : subtituloResultados}
                  </p>
                </div>

                <div className="directorio-ordenar">
                  <label
                    htmlFor="selector-orden"
                    className="directorio-ordenar__etiqueta"
                  >
                    Ordenar:
                  </label>
                  <div className="directorio-ordenar__select-wrapper">
                    <select
                      id="selector-orden"
                      className="directorio-ordenar__select"
                      value={orden}
                      onChange={handleOrden}
                    >
                      <option value="promedio">mejor promedio</option>
                      <option value="nombre">nombre</option>
                      <option value="cursos">más cursos</option>
                      <option value="disponibilidad">
                        disponibilidad próxima
                      </option>
                    </select>
                    <span
                      className="directorio-ordenar__flecha"
                      aria-hidden="true"
                    >
                      ▾
                    </span>
                  </div>
                </div>
              </div>

              <FiltrosActivos
                filtros={filtrosAplicados}
                onQuitar={quitarFiltro}
                onLimpiar={limpiarTodo}
              />

              {cargandoDirectorio ? (
                <EsqueletoCarga cantidad={4} />
              ) : errorDirectorio ? (
                <div className="directorio-ranking__vacio" role="alert">
                  {errorDirectorio}
                </div>
              ) : tutoresPagina.length === 0 ? (
                <EstadoVacio
                  onQuitarFiltros={limpiarTodo}
                  onVerTodos={limpiarTodo}
                />
              ) : (
                <>
                  <div className="directorio-cards-grid">
                    {tutoresPagina.map((tutor) => (
                      <TarjetaTutor
                        key={tutor.id}
                        id={tutor.id}
                        nombre={nombreCompleto(tutor)}
                        carrera={tutor.carrera}
                        ciclo={tutor.ciclo}
                        cursos={tutor.perfilTutor?.cursos ?? []}
                        promedio={tutor.perfilTutor?.promedio ?? 0}
                        totalResenas={tutor.perfilTutor?.totalResenas ?? 0}
                        cursoResenas={filtrosAplicados.curso}
                        modalidad={tutor.perfilTutor?.modalidad ?? "remota"}
                        fotoUrl={tutor.fotoUrl}
                      />
                    ))}
                  </div>

                  <Paginacion
                    pagina={paginaValida}
                    totalPaginas={totalPaginas}
                    totalResultados={totalResultados}
                    porPagina={POR_PAGINA}
                    onCambiar={setPagina}
                  />
                </>
              )}
            </section>
          </div>
        ) : (
          <section
            className="directorio-ranking"
            aria-labelledby="titulo-ranking-directorio"
          >
            <div className="directorio-ranking__encabezado">
              <div>
                <h1 id="titulo-ranking-directorio">Ranking de tutores</h1>
                <p>
                  Ordenado por promedio recibido. Solo se listan tutores con 5 o
                  más calificaciones.
                </p>
              </div>
              <div className="directorio-ranking__filtros">
                <label>
                  <span className="sr-only">Filtrar por curso</span>
                  <select
                    value={cursoRanking}
                    onChange={(event) => setCursoRanking(event.target.value)}
                  >
                    <option value="">Selecciona un curso</option>
                    {cursoRanking && !opciones.cursos.some(curso => curso.codigo === cursoRanking) && (
                      <option value={cursoRanking}>{cursoRanking}</option>
                    )}
                    {opciones.cursos.map((curso) => (
                      <option key={curso.codigo} value={curso.codigo}>
                        {curso.codigo} {curso.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="sr-only">Filtrar por carrera</span>
                  <select
                    value={carreraRanking}
                    onChange={(event) => setCarreraRanking(event.target.value)}
                  >
                    <option value="">Carreras: todas</option>
                    {opciones.carreras.map((carrera) => (
                      <option key={carrera} value={carrera}>
                        {carrera}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {cargandoAcceso || ranking.cargando ? (
              <EsqueletoCarga cantidad={4} />
            ) : !puedeVerRanking ? (
              <p className="directorio-ranking__vacio">
                {token ? "Cambia al rol de estudiante para consultar el ranking." : (
                  <Link to="/login" state={{ desde: "/tutores?vista=ranking" }}>Inicia sesión para consultar el ranking</Link>
                )}
              </p>
            ) : ranking.error || errorFiltrosRanking ? (
              <div className="directorio-ranking__vacio" role="alert">
                <p>{ranking.error || errorFiltrosRanking}</p>
                {ranking.error && <button type="button" onClick={ranking.recargar}>Volver a intentar</button>}
              </div>
            ) : !cursoRanking ? (
              <p className="directorio-ranking__vacio">Selecciona un curso para ver su ranking.</p>
            ) : tutoresRanking.length > 0 ? (
              <ol className="directorio-ranking__lista">
                {tutoresRanking.map((perfil) => {
                  const tutor = perfil.usuario;
                  const nombre = nombreCompleto(tutor);
                  const promedio = perfil.promedio;
                  const fotoUrl = perfil.fotoUrl || tutor.fotoUrl;
                  const cursos = perfil.cursos
                    .map((curso) => curso.codigo)
                    .filter(Boolean)
                    .join(" · ");

                  return (
                    <li className="directorio-ranking__fila" key={tutor.id}>
                      <span className="directorio-ranking__puesto">
                        {perfil.posicion}
                      </span>
                      <div
                        className="directorio-ranking__avatar"
                        aria-hidden="true"
                      >
                        {fotoUrl ? <img src={fotoUrl} alt="" /> : null}
                      </div>
                      <Link
                        className="directorio-ranking__tutor"
                        to={`/tutores/${tutor.id}`}
                      >
                        <strong>{nombre}</strong>
                        <span>
                          {tutor.carrera} · {cursos} ·{" "}
                          {perfil.modalidad ?? "remota"}
                        </span>
                      </Link>
                      <EstrellasRating
                        rating={Math.round(promedio)}
                        readonly
                      />
                      <strong className="directorio-ranking__promedio">
                        {promedio.toFixed(1)}
                      </strong>
                      <Link
                        className="directorio-ranking__total"
                        to={rutaResenasTutor(tutor.id, cursoRanking)}
                        aria-label={`Ver reseñas de ${nombre} (${perfil.totalResenas})`}
                      >
                        {perfil.totalResenas} calificaciones
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="directorio-ranking__vacio">
                No hay tutores con 5 o más calificaciones para los filtros
                seleccionados.
              </p>
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Directorio;
