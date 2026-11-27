const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const serviceRatings = new Set(["Excelente", "Bom", "Regular", "Ruim"]);

function jsonResponse(status: number, body: Record<string, unknown>): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            ...corsHeaders,
            "Content-Type": "application/json"
        }
    });
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, maximumLength: number): string | null {
    if (typeof value !== "string") return null;

    const text = value.trim();
    return text.length <= maximumLength ? text : null;
}

Deno.serve(async (request: Request) => {
    if (request.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    if (request.method !== "POST") {
        return jsonResponse(405, { error: "Método não permitido." });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")?.replace(/\/+$/, "");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const feedbackToEmail = Deno.env.get("FEEDBACK_TO_EMAIL");
    const feedbackFromEmail = Deno.env.get("FEEDBACK_FROM_EMAIL");

    if (!supabaseUrl || !serviceRoleKey) {
        console.error("Feedback service is missing required Supabase environment configuration.");
        return jsonResponse(503, { error: "O serviço de feedback ainda não está configurado." });
    }

    const requestBody = await request.text();
    if (requestBody.length > 12000) {
        return jsonResponse(413, { error: "O feedback excede o tamanho permitido." });
    }

    let payload: unknown;
    try {
        payload = JSON.parse(requestBody);
    } catch {
        return jsonResponse(400, { error: "Os dados enviados são inválidos." });
    }

    if (!isRecord(payload)) {
        return jsonResponse(400, { error: "Os dados enviados são inválidos." });
    }

    if (typeof payload.website === "string" && payload.website.trim()) {
        return jsonResponse(400, { error: "O feedback não pôde ser validado." });
    }

    const productFeedback = readText(payload.product_feedback, 2000);
    const serviceRating = readText(payload.service_rating, 20);
    const improvement = readText(payload.improvement, 2000);
    const comment = readText(payload.comment, 2000);
    const rating = payload.rating;

    if (
        typeof rating !== "number" ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        !productFeedback ||
        !serviceRating ||
        !serviceRatings.has(serviceRating) ||
        improvement === null ||
        comment === null
    ) {
        return jsonResponse(400, { error: "Preencha os campos obrigatórios corretamente." });
    }

    let savedResponse: Response;
    try {
        savedResponse = await fetch(`${supabaseUrl}/rest/v1/feedbacks`, {
            method: "POST",
            headers: {
                apikey: serviceRoleKey,
                Authorization: `Bearer ${serviceRoleKey}`,
                "Content-Type": "application/json",
                Prefer: "return=minimal"
            },
            body: JSON.stringify({
                rating,
                product_feedback: productFeedback,
                service_rating: serviceRating,
                improvement,
                comment
            })
        });
    } catch (error) {
        console.error("Feedback could not be saved.", error);
        return jsonResponse(502, { error: "Não foi possível salvar o feedback." });
    }

    if (!savedResponse.ok) {
        console.error("Feedback could not be saved. Supabase status:", savedResponse.status);
        return jsonResponse(502, { error: "Não foi possível salvar o feedback." });
    }

    const emailText = [
        "Novo feedback recebido pelo site Chiquinho Sorvetes.",
        `Nota: ${rating}/5`,
        `Produtos: ${productFeedback}`,
        `Atendimento: ${serviceRating}`,
        `O que podemos melhorar: ${improvement || "Não informado"}`,
        `Comentário ou sugestão: ${comment || "Não informado"}`
    ].join("\n\n");

    if (!resendApiKey || !feedbackToEmail || !feedbackFromEmail) {
        return jsonResponse(200, { saved: true, emailSent: false });
    }

    try {
        const emailResponse = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${resendApiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                from: feedbackFromEmail,
                to: [feedbackToEmail],
                subject: "Novo feedback - Chiquinho Sorvetes",
                text: emailText
            })
        });

        if (!emailResponse.ok) {
            console.error("Feedback email could not be sent. Resend status:", emailResponse.status);
            return jsonResponse(200, { saved: true, emailSent: false });
        }
    } catch (error) {
        console.error("Feedback email request failed.", error);
        return jsonResponse(200, { saved: true, emailSent: false });
    }

    return jsonResponse(200, { saved: true, emailSent: true });
});
