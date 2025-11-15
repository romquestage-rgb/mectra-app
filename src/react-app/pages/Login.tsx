import { useAuth } from "@getmocha/users-service/react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { Loader2, Shield } from "lucide-react";

export default function LoginPage() {
  const { user, redirectToLogin, isPending } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  if (isPending) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#00264d]">
        <Loader2 className="w-10 h-10 text-[#009e60] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#00264d] via-[#003d6b] to-[#005080] flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-6">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-[#009e60] rounded-full mb-4">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-[#00264d] mb-2">MECTRA</h1>
            <p className="text-gray-600">Sistema de Controle de EPIs</p>
            <p className="text-sm text-gray-500 mt-2">Transareia & Mecbrun</p>
          </div>

          <div className="space-y-4">
            <button
              onClick={redirectToLogin}
              className="w-full bg-[#009e60] hover:bg-[#008050] text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all duration-200 transform hover:scale-105"
            >
              Entrar com Google
            </button>
          </div>

          <div className="text-center text-xs text-gray-500">
            Acesso restrito a colaboradores autorizados
          </div>
        </div>
      </div>
    </div>
  );
}
