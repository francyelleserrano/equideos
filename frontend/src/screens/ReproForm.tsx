import React, { useEffect, useState } from 'react';
import { Alert } from '../alert';
import { useAuth } from '../contexts/AuthContext';
import { Button, Chips, DateInput, Input, Loading, Screen, Select , SomenteLeitura } from '../components/ui';
import { horseService, reproService } from '../services';
import { Equideo } from '../types';
import { brToIso, errMsg, isFutureBr, isoToBr, validDate } from '../utils';

// Valores aceitos pela API
const TIPOS = ['Monta natural', 'Inseminação artificial'];
const SITUACOES = ['Em andamento', 'Interrompida', 'Concluída'];

export default function ReproForm({ route, navigation }: any) {
  const { podeEditar } = useAuth();
  const { equideoId, item } = route.params as { equideoId: string; item?: any };
  const [males, setMales] = useState<Equideo[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({
    tipoCobertura: (item?.tipoCobertura ?? TIPOS[0]) as string,
    reprodutorId: (item?.reprodutorId ?? item?.reprodutor?.id ?? '') as string,
    reprodutorNome: (item?.nomeReprodutor ?? '') as string,
    dataCobertura: isoToBr(item?.dataCobertura),
    dataConfirmacaoPrenhez: isoToBr(item?.dataConfirmacaoPrenhez),
    dataPrevistaParto: isoToBr(item?.dataPrevistaParto),
    dataParto: isoToBr(item?.dataParto),
    situacao: (item?.situacao ?? SITUACOES[0]) as string,
  });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => { horseService.list().then((h) => setMales(h.filter((x) => x.sexo === 'M'))).catch(() => setMales([])); }, []);

  const save = async () => {
    if (!f.dataCobertura) return Alert.alert('Atenção', 'Informe a data da cobertura.');
    if (![f.dataCobertura, f.dataConfirmacaoPrenhez, f.dataPrevistaParto, f.dataParto].every(validDate))
      return Alert.alert('Atenção', 'Use datas no formato dia/mês/ano, por exemplo 30/09/2024.');
    for (const [rot, val] of [['cobertura', f.dataCobertura], ['confirmação da prenhez', f.dataConfirmacaoPrenhez], ['parto', f.dataParto]])
      if (val && isFutureBr(val)) return Alert.alert('Atenção', `A data de ${rot} não pode ser no futuro.`);
    const cob = brToIso(f.dataCobertura), conf = brToIso(f.dataConfirmacaoPrenhez), parto = brToIso(f.dataParto);
    if (conf && cob && conf < cob) return Alert.alert('Atenção', 'A confirmação da prenhez não pode ser antes da cobertura.');
    if (parto && ((cob && parto < cob) || (conf && parto < conf))) return Alert.alert('Atenção', 'O parto não pode ser antes da cobertura ou da confirmação.');
    if (item && !parto && f.situacao === 'Concluída') return Alert.alert('Atenção', 'Para marcar como concluída, informe a data do parto.');

    const empty = item ? null : undefined; // no PUT o corpo é completo
    const body: any = {
      tipoCobertura: f.tipoCobertura,
      dataCobertura: cob,
      reprodutorId: f.reprodutorId || empty,
      nomeReprodutor: f.reprodutorId ? undefined : f.reprodutorNome.trim() || empty,
      dataConfirmacaoPrenhez: conf ?? empty,
      dataPrevistaParto: brToIso(f.dataPrevistaParto) ?? empty, // vazio = o backend calcula cobertura + 340 dias
    };
    if (item) {
      body.dataParto = parto ?? null;
      if (!parto) body.situacao = f.situacao; // com dataParto a API conclui sozinha
    }
    try {
      setSaving(true);
      item ? await reproService.update(equideoId, item.id, body) : await reproService.create(equideoId, body);
      navigation.goBack();
    } catch (e) { Alert.alert('Não foi possível salvar', errMsg(e)); setSaving(false); }
  };

  if (!podeEditar) return <SomenteLeitura />;
  if (!males) return <Loading />;
  return (
    <Screen>
      <Chips label="Tipo de cobertura" value={f.tipoCobertura} onChange={(v) => set('tipoCobertura')(v)} options={TIPOS.map((t) => ({ value: t, label: t }))} />
      <Select label="Reprodutor (cadastrado)" placeholder="Nenhum" allowClear clearLabel="Nenhum (informar nome)" value={f.reprodutorId} onChange={(v) => setF((p) => ({ ...p, reprodutorId: v, reprodutorNome: '' }))} options={males.map((m) => ({ value: m.id, label: m.nome }))} />
      {!f.reprodutorId && <Input label="Reprodutor (informar nome)" value={f.reprodutorNome} onChangeText={set('reprodutorNome')} />}
      <DateInput label="Data da cobertura *" value={f.dataCobertura} onChangeText={set('dataCobertura')} />
      <DateInput label="Confirmação da prenhez" value={f.dataConfirmacaoPrenhez} onChangeText={set('dataConfirmacaoPrenhez')} />
      <DateInput label="Previsão do parto (vazio = cobertura + 340 dias)" value={f.dataPrevistaParto} onChangeText={set('dataPrevistaParto')} />
      {item && <>
        <DateInput label="Data efetiva do parto (conclui a reprodução)" value={f.dataParto} onChangeText={set('dataParto')} />
        {!f.dataParto && <Chips label="Situação" value={f.situacao} onChange={set('situacao')} options={SITUACOES.map((t) => ({ value: t, label: t }))} />}
      </>}
      <Button title={item ? 'Salvar alterações' : 'Registrar cobertura'} onPress={save} loading={saving} />
    </Screen>
  );
}
