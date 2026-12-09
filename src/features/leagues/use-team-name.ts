import { useEffect, useRef, useState } from 'react';

import { api } from '@/api/client';

/**
 * Nome do time de um formulário de liga, já preenchido com o nome do time
 * padrão do perfil (escolhido no cadastro). O usuário pode mudar só nesta liga.
 */
export function useTeamName(): [string, (name: string) => void] {
  const [name, setName] = useState('');
  const touched = useRef(false);

  useEffect(() => {
    let active = true;
    api
      .meMe()
      .then((me) => {
        const fallback = me.profile.defaultTeamName;
        if (active && fallback && !touched.current) setName(fallback);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return [
    name,
    (next: string) => {
      touched.current = true;
      setName(next);
    },
  ];
}
