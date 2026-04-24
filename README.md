# Gestor de Tareas (TO-DO)

Aplicación web fullstack para gestionar tareas personales con operaciones CRUD completas, filtrado por estado, búsqueda y modo oscuro.

## Tecnologías

| Capa | Stack |
|------|-------|
| **Backend** | Java 17, Spring Boot 3.2.5, Spring Data JPA, Maven |
| **Frontend** | HTML5, CSS3, JavaScript (Vanilla) |
| **Base de datos** | MySQL |

## Estructura del proyecto

```
gestor-todo/
├── backend/             # API REST (Spring Boot)
│   ├── src/main/java/com/gestortodo/
│   │   ├── config/      # CORS y manejo global de excepciones
│   │   ├── controller/  # TaskController (endpoints REST)
│   │   ├── dto/         # TaskRequest, TaskResponse, ErrorResponse
│   │   ├── entity/      # Entidad Task (JPA)
│   │   ├── repository/  # TaskRepository (Spring Data)
│   │   └── service/     # TaskService (lógica de negocio)
│   ├── .env.example     # Variables de entorno de ejemplo
│   └── pom.xml
├── frontend/            # Interfaz web
│   ├── css/styles.css
│   ├── js/
│   │   ├── api.js       # Cliente HTTP hacia el backend
│   │   └── app.js       # Lógica de la UI
│   └── index.html
└── gestor_todo.sql      # Script SQL para crear la base de datos
```

## Endpoints de la API

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/tasks` | Listar todas las tareas |
| `GET` | `/api/tasks/{id}` | Obtener una tarea por ID |
| `POST` | `/api/tasks` | Crear una nueva tarea |
| `PUT` | `/api/tasks/{id}` | Actualizar una tarea |
| `PATCH` | `/api/tasks/{id}/status` | Cambiar el estado de una tarea |
| `DELETE` | `/api/tasks/{id}` | Eliminar una tarea |

**Estados disponibles:** `PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`

## Requisitos previos

- **Java 17+**
- **Maven 3.8+**
- **MySQL / MariaDB** (o XAMPP con phpMyAdmin)

## Instalación y ejecución

### 1. Base de datos

Importa el archivo `gestor_todo.sql` en tu servidor MySQL para crear la base de datos y las tablas necesarias.

### 2. Backend

```bash
cd backend

# Copia el archivo de ejemplo y configura tus credenciales
cp .env.example .env
```

Edita `.env` con tus datos de conexión:

```env
SERVER_PORT=8081
DB_HOST=localhost
DB_PORT=3306
DB_NAME=gestor_todo
DB_USERNAME=tu_usuario
DB_PASSWORD=tu_contraseña
```

Ejecuta el servidor:

```bash
./mvnw spring-boot:run
```

El backend se levantará en `http://localhost:8081`.

### 3. Frontend

Abre `frontend/index.html` directamente en el navegador o utiliza un servidor local (por ejemplo, la extensión Live Server de VS Code). El frontend se conecta al backend en `http://localhost:8081/api`.

## Funcionalidades

- **CRUD de tareas** — crear, ver detalle, editar y eliminar
- **Filtrado por estado** — pendientes, en progreso, completadas, canceladas
- **Búsqueda** en tiempo real por título
- **Ordenamiento** — por fecha de creación, vencimiento o título
- **Modo oscuro / claro**
- **Sidebar responsive** con contadores de tareas por estado
- **Notificaciones toast** para feedback visual
