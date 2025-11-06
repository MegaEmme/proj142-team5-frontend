import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CheckoutPage from "./CheckoutPage";
import GlobalContext from "../contexts/globalcontext";
import axios from "axios";
import { MemoryRouter } from "react-router-dom";

// language: jsx

// Mock axios
jest.mock("axios");

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
    ...jest.requireActual("react-router-dom"),
    useNavigate: () => mockNavigate,
}));

const mockCart = [
    { price: "10.00" },
    { price: "5.00" },
];

const renderWithContext = (cart = mockCart) => {
    const contextValue = {
        cart,
        setCart: jest.fn(),
        submittedData: null,
        setSubmittedData: jest.fn(),
    };
    return render(
        <GlobalContext.Provider value={contextValue}>
            <MemoryRouter>
                <CheckoutPage onBack={jest.fn()} />
            </MemoryRouter>
        </GlobalContext.Provider>
    );
};

describe("CheckoutPage", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("rende tutti i campi del form", () => {
        renderWithContext();
        expect(screen.getByLabelText(/Nome/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Cognome/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Indirizzo/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Telefono/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Indietro/i })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Conferma/i })).toBeInTheDocument();
    });

    it("invia l'ordine e le mail, poi fa il redirect", async () => {
        axios.post.mockResolvedValue({ data: {} });

        renderWithContext();

        fireEvent.change(screen.getByLabelText(/Nome/i), { target: { value: "Mario" } });
        fireEvent.change(screen.getByLabelText(/Cognome/i), { target: { value: "Rossi" } });
        fireEvent.change(screen.getByLabelText(/Indirizzo/i), { target: { value: "Via Roma 1" } });
        fireEvent.change(screen.getByLabelText(/Telefono/i), { target: { value: "1234567890" } });
        fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: "mario@rossi.it" } });

        fireEvent.click(screen.getByRole("button", { name: /Conferma/i }));

        await waitFor(() => {
            // Chiamata ordine
            expect(axios.post).toHaveBeenCalledWith(
                "http://127.0.0.1:3000/api/orders",
                expect.objectContaining({
                    first_name: "Mario",
                    last_name: "Rossi",
                    address: "Via Roma 1",
                    phone_number: "1234567890",
                    email: "mario@rossi.it",
                    total_price: 15,
                })
            );
        });

        await waitFor(() => {
            // Mail acquirente
            expect(axios.post).toHaveBeenCalledWith(
                "http://127.0.0.1:3000/api/send-mail",
                expect.objectContaining({
                    to: "mario@rossi.it",
                    subject: expect.any(String),
                    body: expect.stringContaining("Mario Rossi"),
                })
            );
        });

        await waitFor(() => {
            // Mail proprietario
            expect(axios.post).toHaveBeenCalledWith(
                "http://127.0.0.1:3000/api/send-mail",
                expect.objectContaining({
                    to: "proprietario@sergenteserpente.it",
                    subject: expect.any(String),
                    body: expect.stringContaining("Mario Rossi"),
                })
            );
        });

        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith("/payPal");
        });
    });

    it("mostra il messaggio di successo dopo l'ordine", async () => {
        axios.post.mockResolvedValue({ data: {} });

        renderWithContext();

        fireEvent.change(screen.getByLabelText(/Nome/i), { target: { value: "Mario" } });
        fireEvent.change(screen.getByLabelText(/Cognome/i), { target: { value: "Rossi" } });
        fireEvent.change(screen.getByLabelText(/Indirizzo/i), { target: { value: "Via Roma 1" } });
        fireEvent.change(screen.getByLabelText(/Telefono/i), { target: { value: "1234567890" } });
        fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: "mario@rossi.it" } });

        fireEvent.click(screen.getByRole("button", { name: /Conferma/i }));

        await waitFor(() => {
            expect(screen.getByText(/Ordine effettuato con successo/i)).toBeInTheDocument();
            expect(screen.getByText(/Mario Rossi/)).toBeInTheDocument();
            expect(screen.getByText(/Via Roma 1/)).toBeInTheDocument();
            expect(screen.getByText(/mario@rossi.it/)).toBeInTheDocument();
        });
    });

    it("gestisce l'errore nell'invio ordine", async () => {
        axios.post.mockRejectedValueOnce(new Error("Errore ordine"));

        renderWithContext();

        fireEvent.change(screen.getByLabelText(/Nome/i), { target: { value: "Mario" } });
        fireEvent.change(screen.getByLabelText(/Cognome/i), { target: { value: "Rossi" } });
        fireEvent.change(screen.getByLabelText(/Indirizzo/i), { target: { value: "Via Roma 1" } });
        fireEvent.change(screen.getByLabelText(/Telefono/i), { target: { value: "1234567890" } });
        fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: "mario@rossi.it" } });

        fireEvent.click(screen.getByRole("button", { name: /Conferma/i }));

        await waitFor(() => {
            expect(axios.post).toHaveBeenCalledWith(
                "http://127.0.0.1:3000/api/orders",
                expect.any(Object)
            );
        });
        // Il messaggio di successo NON deve essere mostrato
        expect(screen.queryByText(/Ordine effettuato con successo/i)).not.toBeInTheDocument();
    });
});