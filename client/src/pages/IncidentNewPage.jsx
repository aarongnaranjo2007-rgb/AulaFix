import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createIncident, getIncidentOptions } from '../api/incidents.js';
import { useAuth } from '../auth/useAuth.js';

const INITIAL_VALUES = {
  title: '',
  description: '',
  category: '',
  space: '',
  floor: '',
  detail: '',
};

const MAX_DETAIL_LENGTH = 200;
const API_FIELD_NAMES = new Set([
  'title',
  'description',
  'category',
  'space',
  'floor',
  'detail',
]);

const getOptionsErrorMessage = (error) => {
  if (error?.status === 0) {
    return 'No se ha podido conectar con la API.';
  }

  return 'No se han podido cargar las opciones. Inténtalo de nuevo.';
};

const getSubmitErrorMessage = (error) => {
  if (error?.status === 0) {
    return 'No se ha podido conectar con la API. Inténtalo de nuevo.';
  }

  if (error?.status === 403) {
    return 'No tienes permisos para crear incidencias.';
  }

  if (typeof error?.status === 'number' && error.status >= 500) {
    return 'No se ha podido guardar la incidencia. Inténtalo de nuevo.';
  }

  return error?.message || 'No se ha podido guardar la incidencia.';
};

export default function IncidentNewPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [options, setOptions] = useState(null);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadOptions = async () => {
      setOptionsLoading(true);
      setOptionsError('');

      try {
        const data = await getIncidentOptions();

        if (!cancelled) {
          setOptions(data);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        if (error?.status === 401) {
          logout();
          return;
        }

        setOptions(null);
        setOptionsError(getOptionsErrorMessage(error));
      } finally {
        if (!cancelled) {
          setOptionsLoading(false);
        }
      }
    };

    loadOptions();

    return () => {
      cancelled = true;
    };
  }, [optionsAttempt, logout]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setValues((currentValues) => ({ ...currentValues, [name]: value }));
    setFieldErrors((currentErrors) => {
      if (!currentErrors[name]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[name];
      return nextErrors;
    });
  };

  const validate = () => {
    const errors = {};

    if (!values.title.trim()) {
      errors.title = 'El título es obligatorio';
    }

    if (!values.description.trim()) {
      errors.description = 'La descripción es obligatoria';
    }

    if (!values.category) {
      errors.category = 'La categoría es obligatoria';
    }

    if (!values.space) {
      errors.space = 'El espacio es obligatorio';
    }

    if (!values.floor) {
      errors.floor = 'La planta es obligatoria';
    }

    if (values.detail.length > MAX_DETAIL_LENGTH) {
      errors.detail = `El detalle no puede superar los ${MAX_DETAIL_LENGTH} caracteres`;
    }

    return errors;
  };

  const applyApiError = (error) => {
    if (error?.status === 400 && error.errors) {
      const nextFieldErrors = {};
      const unknownMessages = [];

      Object.entries(error.errors).forEach(([field, message]) => {
        if (API_FIELD_NAMES.has(field)) {
          nextFieldErrors[field] = message;
        } else {
          unknownMessages.push(message);
        }
      });

      setFieldErrors(nextFieldErrors);

      if (
        unknownMessages.length > 0 ||
        Object.keys(nextFieldErrors).length === 0
      ) {
        setFormError(
          unknownMessages.join(' ') ||
            error.message ||
            'No se ha podido guardar la incidencia.',
        );
      }

      return;
    }

    setFormError(getSubmitErrorMessage(error));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const errors = validate();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);

    const payload = {
      title: values.title,
      description: values.description,
      category: values.category,
      location: {
        space: values.space,
        floor: values.floor,
      },
    };

    if (values.detail) {
      payload.location.detail = values.detail;
    }

    try {
      const { incident } = await createIncident(payload);

      navigate(`/incidents/${incident._id}`, {
        replace: true,
        state: { created: true },
      });
    } catch (error) {
      if (error?.status === 401) {
        logout();
        setSubmitting(false);
        return;
      }

      applyApiError(error);
      setSubmitting(false);
    }
  };

  if (optionsLoading || (!options && !optionsError)) {
    return (
      <main>
        <h1>AulaFix</h1>
        <h2>Nueva incidencia</h2>
        <p role="status">Cargando opciones…</p>
      </main>
    );
  }

  if (optionsError) {
    return (
      <main>
        <h1>AulaFix</h1>
        <h2>Nueva incidencia</h2>
        <p role="alert">{optionsError}</p>
        <button
          type="button"
          onClick={() => setOptionsAttempt((attempt) => attempt + 1)}
        >
          Reintentar
        </button>
      </main>
    );
  }

  return (
    <main>
      <h1>AulaFix</h1>
      <h2>Nueva incidencia</h2>

      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="space">Espacio</label>
          <select
            id="space"
            name="space"
            value={values.space}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.space)}
            aria-describedby={fieldErrors.space ? 'space-error' : undefined}
          >
            <option value="">Selecciona un espacio</option>
            {options.spaces.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldErrors.space && (
            <p id="space-error" className="field-error">
              {fieldErrors.space}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="floor">Planta</label>
          <select
            id="floor"
            name="floor"
            value={values.floor}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.floor)}
            aria-describedby={fieldErrors.floor ? 'floor-error' : undefined}
          >
            <option value="">Selecciona una planta</option>
            {options.floors.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldErrors.floor && (
            <p id="floor-error" className="field-error">
              {fieldErrors.floor}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="detail">Detalle (opcional)</label>
          <textarea
            id="detail"
            name="detail"
            rows={2}
            maxLength={MAX_DETAIL_LENGTH}
            value={values.detail}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.detail)}
            aria-describedby={fieldErrors.detail ? 'detail-error' : undefined}
          />
          {fieldErrors.detail && (
            <p id="detail-error" className="field-error">
              {fieldErrors.detail}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="category">Categoría</label>
          <select
            id="category"
            name="category"
            value={values.category}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.category)}
            aria-describedby={fieldErrors.category ? 'category-error' : undefined}
          >
            <option value="">Selecciona una categoría</option>
            {options.categories.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldErrors.category && (
            <p id="category-error" className="field-error">
              {fieldErrors.category}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="title">Título</label>
          <input
            id="title"
            name="title"
            type="text"
            value={values.title}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? 'title-error' : undefined}
          />
          {fieldErrors.title && (
            <p id="title-error" className="field-error">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="description">Descripción</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={values.description}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? 'description-error' : undefined
            }
          />
          {fieldErrors.description && (
            <p id="description-error" className="field-error">
              {fieldErrors.description}
            </p>
          )}
        </div>

        {formError && <p role="alert">{formError}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Guardando…' : 'Crear incidencia'}
        </button>
      </form>
    </main>
  );
}
