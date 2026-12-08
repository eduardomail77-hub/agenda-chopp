import { useEffect, useState } from 'react';
import { updatePedido, deletePedido } from '../services/api';
import FormPedido from './FormPedido';

const soData = (v) => (v ? String(v).split('T')[0] : '');

/** Link do WhatsApp com aviso de cancelamento, pro cliente poder responder se foi engano. */
function linkAvisoCancelamento(pedido) {
  let tel = String(pedido.telefone || '').replace(/\D/g, '');
  if (tel.length < 10) return null;
  if (!tel.startsWith('55')) tel = '55' + tel;
  const data = soData(pedido.data_entrega).split('-').reverse().join('/');
  const hora = pedido.hora_entrega ? ` às ${String(pedido.hora_entrega).slice(0, 5)}` : '';
  const texto =
    `Olá, ${pedido.cliente}! Aqui é da Cervejaria Fora da Lei.\n\n` +
    `Seu pedido de chopp para ${data}${hora} foi cancelado.\n\n` +
    'Se foi um engano ou se quiser remarcar, é só responder esta mensagem.';
  return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
}

export default function EditarPedido({ pedido, orders, ehAdmin, onSalvo, onFechar }) {
  const [cancelando, setCancelando] = useState(false);
  const [cancelado, setCancelado] = useState(false);
  const [erro, setErro] = useState(null);

  // Esc fecha, e a página atrás não rola junto com o modal
  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && onFechar();
    window.addEventListener('keydown', aoTeclar);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', aoTeclar);
      document.body.style.overflow = '';
    };
  }, [onFechar]);

  async function handleSubmit(dados) {
    const salvo = await updatePedido(pedido.id, dados);
    onSalvo(salvo);
  }

  /** Apaga o pedido, libera as chopeiras e tira os eventos do Google Agenda. */
  async function cancelarPedido() {
    const ok = confirm(
      `Cancelar o pedido de ${pedido.cliente}?\n\n` +
        'Ele sai da agenda, as chopeiras ficam livres e os eventos somem do Google Agenda. ' +
        'Não dá para desfazer.'
    );
    if (!ok) return;

    setCancelando(true);
    setErro(null);
    try {
      await deletePedido(pedido.id);
      setCancelado(true);
    } catch (e) {
      setErro(`Não consegui cancelar: ${e.message}`);
      setCancelando(false);
    }
  }

  if (cancelado) {
    const zap = linkAvisoCancelamento(pedido);
    const fechar = () => onSalvo({ aviso: null });
    return (
      <div className="modalFundo" onClick={fechar}>
        <div className="modalCaixa estreita" onClick={(e) => e.stopPropagation()}>
          <div className="modalTopo">
            <div>
              <h2>Pedido cancelado</h2>
              <p className="hint" style={{ margin: 0 }}>{pedido.cliente}</p>
            </div>
          </div>
          <div className="form">
            <p className="hint">
              As chopeiras foram liberadas e os eventos saíram do Google Agenda. Avise o cliente:
              se foi engano, ele responde e vocês relançam.
            </p>
            {zap ? (
              <a className="btn-primary" href={zap} target="_blank" rel="noopener noreferrer"
                style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>
                Avisar cliente no WhatsApp
              </a>
            ) : (
              <div className="error">Esse pedido não tem um telefone válido, avise o cliente por outro meio.</div>
            )}
            <div className="formFoot">
              <button type="button" className="btn-sair" onClick={fechar}>Fechar</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modalFundo" onClick={onFechar}>
      <div className="modalCaixa" onClick={(e) => e.stopPropagation()}>
        <div className="modalTopo">
          <div>
            <h2>Editar pedido</h2>
            <p className="hint" style={{ margin: 0 }}>
              {pedido.cliente}
              {pedido.status === 'confirmado' &&
                ' · já confirmado, salvar atualiza os eventos no Google Agenda'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {ehAdmin && (
              <button
                type="button"
                className="btn-cancelar-pedido"
                onClick={cancelarPedido}
                disabled={cancelando}
              >
                {cancelando ? 'Cancelando...' : 'Cancelar pedido'}
              </button>
            )}
            <button className="modalFechar" onClick={onFechar} title="Fechar">
              ✕
            </button>
          </div>
        </div>

        {erro && <div className="error" style={{ margin: '16px 24px 0' }}>{erro}</div>}

        <FormPedido
          pedido={pedido}
          orders={orders}
          onSubmit={handleSubmit}
          onCancel={onFechar}
          textoCancelar="Fechar sem salvar"
          textoBotao="Salvar alterações"
        />
      </div>
    </div>
  );
}
