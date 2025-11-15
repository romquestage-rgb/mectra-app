import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import type { Collaborator, CollaboratorInput } from "@/shared/types";

interface CollaboratorModalProps {
  collaborator: Collaborator | null;
  onClose: () => void;
}

export default function CollaboratorModal({ collaborator, onClose }: CollaboratorModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<CollaboratorInput>({
    name: "",
    cpf: "",
    company: "Transareia",
    function: "",
    sector: null,
    registration: null,
    admission_date: null,
    phone: null,
    email: null,
    shirt_size: null,
    pants_size: null,
    shoe_size: null,
  });

  useEffect(() => {
    if (collaborator) {
      setFormData({
        name: collaborator.name,
        cpf: collaborator.cpf,
        company: collaborator.company,
        function: collaborator.function,
        sector: collaborator.sector,
        registration: collaborator.registration,
        admission_date: collaborator.admission_date,
        phone: collaborator.phone,
        email: collaborator.email,
        shirt_size: collaborator.shirt_size,
        pants_size: collaborator.pants_size,
        shoe_size: collaborator.shoe_size,
      });
    }
  }, [collaborator]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const url = collaborator 
        ? `/api/collaborators/${collaborator.id}` 
        : "/api/collaborators";
      
      const method = collaborator ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        onClose();
      } else {
        alert("Erro ao salvar colaborador");
      }
    } catch (error) {
      console.error("Error saving collaborator:", error);
      alert("Erro ao salvar colaborador");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-2xl font-bold text-[#00264d]">
            {collaborator ? "Editar Colaborador" : "Novo Colaborador"}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                CPF *
              </label>
              <input
                type="text"
                required
                value={formData.cpf}
                onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Empresa *
              </label>
              <select
                required
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value as "Transareia" | "Mecbrun" })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              >
                <option value="Transareia">Transareia</option>
                <option value="Mecbrun">Mecbrun</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Função *
              </label>
              <input
                type="text"
                required
                value={formData.function}
                onChange={(e) => setFormData({ ...formData, function: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Setor
              </label>
              <input
                type="text"
                value={formData.sector || ""}
                onChange={(e) => setFormData({ ...formData, sector: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Matrícula
              </label>
              <input
                type="text"
                value={formData.registration || ""}
                onChange={(e) => setFormData({ ...formData, registration: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Data de Admissão
              </label>
              <input
                type="date"
                value={formData.admission_date || ""}
                onChange={(e) => setFormData({ ...formData, admission_date: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Telefone
              </label>
              <input
                type="tel"
                value={formData.phone || ""}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                E-mail
              </label>
              <input
                type="email"
                value={formData.email || ""}
                onChange={(e) => setFormData({ ...formData, email: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número da Camisa
              </label>
              <input
                type="text"
                value={formData.shirt_size || ""}
                onChange={(e) => setFormData({ ...formData, shirt_size: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número da Calça
              </label>
              <input
                type="text"
                value={formData.pants_size || ""}
                onChange={(e) => setFormData({ ...formData, pants_size: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Número do Calçado
              </label>
              <input
                type="text"
                value={formData.shoe_size || ""}
                onChange={(e) => setFormData({ ...formData, shoe_size: e.target.value || null })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#009e60] focus:border-transparent"
              />
            </div>
          </div>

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
                  Salvando...
                </>
              ) : (
                "Salvar"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
