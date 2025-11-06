import React from "react";
import axios from "axios";
import { toast } from "react-toastify";

type SendMailButtonProps = {
  mailData: {
    to: string;
    subject: string;
    body: string;
    // altri campi se necessari
  };
};

const SendMailButton: React.FC<SendMailButtonProps> = ({ mailData }) => {
  const handleSendMail = async () => {
    try {
      await axios.post("/api/send-mail", mailData);
      toast.success("Email inviata con successo!");
    } catch (error) {
      toast.error("Errore nell'invio dell'email.");
    }
  };

  return (
    <button onClick={handleSendMail}>
      Invia Email
    </button>
  );
};

export default SendMailButton;
