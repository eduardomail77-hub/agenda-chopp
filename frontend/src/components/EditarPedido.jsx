import { useEffect, useState } from 'react';
import { updatePedido, deletePedido } from '../services/api';
import FormPedido from './FormPedido';

export default function EditarPedido({ pedido, orders, ehAdmin, onSalvo, onFechar }) {
  const [cancelando, setCancelando] = useState(false);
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
      onSalvo({ aviso: null });
    } catch (e) {
      setErro(`Não consegui cancelar: ${e.message}`);
      setCancelando(false);
    }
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
