import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Hook personalizado que envolve o useState do React com verificações para garantir
 * que as atualizações de estado não sejam aplicadas após o componente ser desmontado.
 * Isso previne os avisos "Can't perform a React state update on an unmounted component"
 */
export function useSafeState<T>(initialState: T | (() => T)): [
  T,
  (value: React.SetStateAction<T>) => void
] {
  const [state, setState] = useState<T>(initialState);
  const mountedRef = useRef<boolean>(true);

  // Marca o componente como desmontado quando ele é removido
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Wrapper para setState que só executa se o componente estiver montado
  const setSafeState = useCallback((value: React.SetStateAction<T>) => {
    if (mountedRef.current) {
      setState(value);
    }
  }, []);

  return [state, setSafeState];
}

// Versão específica para React.Dispatch interface
export function useSafeStateDispatch<T>(initialState: T | (() => T)): [
  T,
  React.Dispatch<React.SetStateAction<T>>
] {
  return useSafeState(initialState);
} 