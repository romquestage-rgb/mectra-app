import { useState, useEffect } from "react";
import { X, Loader2, Plus, Trash2 } from "lucide-react";
import SignatureCanvas from "@/react-app/components/SignatureCanvas";
import type { Collaborator, EPI } from "@/shared/types";

interface DeliveryModalProps {
  onClose: () => void;
}

interface DeliveryItem {
  epi_id: number;
  quantity: number;
}

export default function DeliveryModal({ onClose }: DeliveryModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [epis, setEpis] = useState<EPI[]>([]);
  const [selectedCollaboratorId, setSelectedCollaboratorId] = useState<number | null>(null);
  const [signatureType, setSignatureType] = useState<"local" | "remote">("local");
  const [items, setItems] = useState<DeliveryItem[]>([{ epi_id: 0, quantity: 1 }]);
  const [showSignature, setShowSignature] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [collabRes, episRes] = await Promise.all([
        fetch("/api/collaborators"),
        fetch("/api/epis"),
      ]);
      const collabData = await collabRes.json();
      const episData = await episRes.json();
      setCollaborators(collabData);
      setEpis(episData);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const addItem = () => {
    setItems([...items, { epi_id: 0, quantity: 1 }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof DeliveryItem, value: number) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCollaboratorId) {
      alert("Selecione um colaborador");
      return;
    }

    if (items.some((item) => item.epi_id === 0 || item.quantity < 1)) {
      alert("Preencha todos os itens corretamente");
      return;
    }

    if (signatureType === "local" && !signatureData) {
      setShowSignature(true);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/deliveries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collaborator_id: selectedCollaboratorId,
          signature_type: signatureType,
          items,
          signature_data: signatureType === "local" ? signatureData : null,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        
        // If remote signature, show the link to the user
        if (signatureType === "remote" && data.signature_link) {
          const link = `${window.location.origin}/sign/${data.hash}`;
          
          // Copy to clipboard
          navigator.clipboard.writeText(link).then(() => {
            alert(`Link de assinatura copiado para a área de transferência:\n\n${link}\n\nEnvie este link para o colaborador assinar a entrega.`);
          }).catch(() => {
            alert(`Link de assinatura gerado:\n\n${link}\n\nEnvie este link para o colaborador assinar a entrega.`);
          });
        }
        
        onClose();
      } else {
        alert("Erro ao registrar entrega");
      }
    } catch (error) {
      console.error("Error creating delivery:", error);
      alert("Erro ao registrar entrega");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignatureSave = (signature: string) => {
    setSignatureData(signature);
    setShowSignature(false);
  };

  if (showSignature) {
    return (
      <SignatureCanvas
        onSave={handleSignatureSave}
        onCancel={() => setShowSignature(false)}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-2xl font-bold text-[#00264d]">Nova Entrega de EPI</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Colaborador *
            </label>
            <select
              required
              value={selectedCollaboratorId || ""}
              onChange={(e) => setSelectedCollaboratorId(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
            >
              <option value="">Selecione um colaborador</option>
              {collaborators.map((collab) => (
                <option key={collab.id} value={collab.id}>
                  {collab.name} - {collab.company}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de Assinatura *
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="signatureType"
                  value="local"
                  checked={signatureType === "local"}
                  onChange={(e) => setSignatureType(e.target.value as "local" | "remote")}
                  className="w-4 h-4 text-[#009e60] focus:ring-[#009e60]"
                />
                <span>Local (Presencial)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="signatureType"
                  value="remote"
                  checked={signatureType === "remote"}
                  onChange={(e) => setSignatureType(e.target.value as "local" | "remote")}
                  className="w-4 h-4 text-[#009e60] focus:ring-[#009e60]"
                />
                <span>Remota (Link)</span>
              </label>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                EPIs para Entrega *
              </label>
              <button
                type="button"
                onClick={addItem}
                className="flex items-center gap-1 text-sm text-[#009e60] hover:text-[#008050]"
              >
                <Plus className="w-4 h-4" />
                Adicionar Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={index} className="flex gap-2">
                  <select
                    required
                    value={item.epi_id}
                    onChange={(e) => updateItem(index, "epi_id", Number(e.target.value))}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
                  >
                    <option value={0}>Selecione um EPI</option>
                    {epis.map((epi) => (
                      <option key={epi.id} value={epi.id}>
                        {epi.name} (Estoque: {epi.quantity})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    required
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, "quantity", Number(e.target.value))}
                    placeholder="Qtd"
                    className="w-24 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
                  />

                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {signatureType === "local" && signatureData && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assinatura Capturada
              </label>
              <div className="border border-gray-300 rounded-lg p-2">
                <img src={signatureData} alt="Assinatura" className="max-h-32 mx-auto" />
              </div>
              <button
                type="button"
                onClick={() => setShowSignature(true)}
                className="mt-2 text-sm text-[#009e60] hover:text-[#008050]"
              >
                Alterar assinatura
              </button>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-[#009e60] hover:bg-[#008050] text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processando...
                </>
              ) : signatureType === "local" && !signatureData ? (
                "Capturar Assinatura"
              ) : (
                "Registrar Entrega"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
