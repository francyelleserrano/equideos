import React from 'react';
import { Alert } from '../alert';
import { Accordion, Button, Screen } from '../components/ui';
import ChangePasswordForm from '../components/ChangePasswordForm';
import NomeCrud from '../components/NomeCrud';
import UsersPanel from '../components/UsersPanel';
import { useLoad } from '../components/useLoad';
import { useAuth } from '../contexts/AuthContext';
import { coatService, horseService, racaService } from '../services';
import { errMsg } from '../utils';

// O README da API ainda não lista editar/excluir pelagem; se o backend não tiver, o aviso explica.
const msgPelagem = (e: any) =>
  [404, 405].includes(e?.response?.status)
    ? 'O servidor ainda não tem essa operação para pelagens (PUT e DELETE em /pelagem/:id). Peça para o responsável pelo backend adicionar.'
    : errMsg(e);

export default function Cadastros() {
  const { signOut, isSuperAdmin, podeEditar } = useAuth();
  const { data, loading, reload } = useLoad(async () => {
    const [coats, racas, horses] = await Promise.all([coatService.list(), racaService.list(), horseService.list()]);
    return { coats, racas, horses };
  });
  const usoPelagem = (id: string) => data?.horses.filter((h) => h.pelagemId === id).length ?? 0;
  const usoRaca = (id: string) => data?.horses.filter((h) => h.racaId === id).length ?? 0;
  const plural = (n?: number) => `${n ?? 0} cadastrada${n === 1 ? '' : 's'}`;

  return (
    <Screen>
      <Accordion title="Raças" subtitle={data ? plural(data.racas.length) : undefined}>
        <NomeCrud
          singular="raça" novoRotulo="Nova raça" placeholder="Ex.: Mangalarga Marchador"
          itens={data?.racas} loading={loading} podeEditar={podeEditar} uso={usoRaca}
          onCreate={async (n) => { await racaService.create(n); await reload(); }}
          onUpdate={async (id, n) => { await racaService.update(id, n); await reload(); }}
          onRemove={async (id) => { await racaService.remove(id); await reload(); }}
        />
      </Accordion>

      <Accordion title="Pelagens" subtitle={data ? plural(data.coats.length) : undefined}>
        <NomeCrud
          singular="pelagem" novoRotulo="Nova pelagem" placeholder="Ex.: Castanha"
          itens={data?.coats} loading={loading} podeEditar={podeEditar} uso={usoPelagem} bloquearEmUso erro={msgPelagem}
          onCreate={async (n) => { await coatService.create(n); await reload(); }}
          onUpdate={async (id, n) => { await coatService.update(id, n); await reload(); }}
          onRemove={async (id) => { await coatService.remove(id); await reload(); }}
        />
      </Accordion>

      {isSuperAdmin && (
        <Accordion title="Usuários" subtitle="Cadastrar e gerenciar as pessoas com acesso">
          <UsersPanel />
        </Accordion>
      )}

      <Accordion title="Minha conta" subtitle="Alterar minha senha">
        <ChangePasswordForm />
      </Accordion>

      <Button title="Sair da conta" variant="danger" onPress={() => Alert.alert('Sair', 'Deseja sair da conta?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Sair', onPress: signOut }])} style={{ marginTop: 8 }} />
    </Screen>
  );
}
