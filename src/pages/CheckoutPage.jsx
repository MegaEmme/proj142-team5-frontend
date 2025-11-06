import { useState, useContext, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { clearCart } from "../utils/cartUtils";
import GlobalContext from "../contexts/globalcontext";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:3000";
const OWNER_EMAIL = import.meta.env.VITE_OWNER_EMAIL || "proprietario@sergenteserpente.it";

export default function CheckoutPage({ onBack }) {
  const navigate = useNavigate();
  const { cart, setCart, submittedData, setSubmittedData } = useContext(GlobalContext);
  const [totalPrice, setTotalPrice] = useState(0);
  const [formData, setFormData] = useState({
    status: "pagato",
    payment_method: "Paypal",
    first_name: "",
    last_name: "",
    address: "",
    phone_number: "",
    email: "",
  });

  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderError, setOrderError] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const total = cart.reduce((acc, item) => acc + parseFloat(item.price), 0);
    setTotalPrice(Number(total.toFixed(2)));
  }, [cart]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const REQUIRED_FIELDS = [
    "status",
    "payment_method",
    "first_name",
    "last_name",
    "address",
    "phone_number",
    "email",
    "total_price",
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setOrderError(false);

    if (!cart || cart.length === 0) {
      setOrderError("Il carrello è vuoto.");
      return;
    }

    const updatedFormData = {
      ...formData,
      total_price: Number(totalPrice),
    };

    const missingFields = REQUIRED_FIELDS.filter(
      (field) =>
        updatedFormData[field] === undefined ||
        updatedFormData[field] === null ||
        updatedFormData[field] === ""
    );
    if (missingFields.length > 0) {
      setOrderError(`Campi mancanti: ${missingFields.join(", ")}`);
      return;
    }

    setSending(true);
    console.log("Dati inviati a /api/orders:", updatedFormData);

    try {
      const orderRes = await axios.post(`${API_URL}/api/orders`, updatedFormData);
      console.log("✅ Ordine salvato:", orderRes.data);

      const mailAcquirente = axios.post(`${API_URL}/api/send-mail`, {
        to: updatedFormData.email,
        subject: "Conferma ordine - Sergente Serpente",
        html: `
          <h2>Grazie per il tuo ordine, ${updatedFormData.first_name} ${updatedFormData.last_name}!</h2>
          <p>Il tuo ordine è stato ricevuto e sarà processato a breve.</p>
          <p><strong>Totale:</strong> ${updatedFormData.total_price} €</p>
        `,
      });

      const mailProprietario = axios.post(`${API_URL}/api/send-mail`, {
        to: OWNER_EMAIL,
        subject: "Nuovo ordine ricevuto",
        html: `
          <h3>Nuovo ordine da ${updatedFormData.first_name} ${updatedFormData.last_name}</h3>
          <p>Email: ${updatedFormData.email}<br/>
          Telefono: ${updatedFormData.phone_number}<br/>
          Totale: ${updatedFormData.total_price} €</p>
        `,
      });

      const results = await Promise.allSettled([mailAcquirente, mailProprietario]);
      console.log("📨 Risultati email:", results);

      const mailErrors = results
        .map((res, i) => (res.status === "rejected" ? (i === 0 ? "cliente" : "proprietario") : null))
        .filter(Boolean);

      if (mailErrors.length > 0) {
        setOrderError(`⚠️ Errore invio mail a: ${mailErrors.join(", ")}. L'ordine è comunque salvato.`);
        toast.warning(`⚠️ Mail non inviata a: ${mailErrors.join(", ")}`);
      } else {
        toast.success("🎉 Ordine completato e mail inviate!");
      }

      setSubmittedData(updatedFormData);
      setOrderSuccess(true);
      clearCart();
      setCart([]);
      navigate("/payPal");
    } catch (err) {
      console.error("❌ Errore invio ordine:", err);
      toast.error("Errore durante l'invio. Riprova più tardi.");
      setOrderError(err?.response?.data?.message || "Errore durante l'ordine");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="card my-4 defaultcard">
      <div className="card-body">
        <h2 className="mb-4">Inserisci i tuoi dati</h2>
        <form onSubmit={handleSubmit}>
          {["first_name", "last_name", "address", "phone_number", "email"].map((field, i) => (
            <div key={field} className="mb-3">
              <label className="form-label">
                {["Nome", "Cognome", "Indirizzo", "Telefono", "Email"][i]}
              </label>
              <input
                type={field === "email" ? "email" : field === "phone_number" ? "tel" : "text"}
                className="form-control"
                name={field}
                value={formData[field]}
                onChange={handleChange}
                required
              />
            </div>
          ))}

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button className="btn btnblog" onClick={onBack} type="button" disabled={sending}>
              Indietro
            </button>
            <button type="submit" className="btn btnblog" disabled={sending}>
              {sending ? "Invio in corso..." : "Conferma"}
            </button>
          </div>

          {orderError && (
            <div className="alert alert-danger mt-3">
              Errore nell'invio dell'ordine.{" "}
              {typeof orderError === "string" ? orderError : "Riprova più tardi."}
            </div>
          )}

          {submittedData && orderSuccess && (
            <div className="bg-success p-4 rounded mt-3">
              Ordine effettuato con successo!<br />
              <strong>{formData.first_name} {formData.last_name}</strong> -{" "}
              <strong>{formData.address}</strong><br />
              Email: <strong>{formData.email}</strong> -{" "}
              Totale: <strong>{submittedData.total_price} €</strong>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
