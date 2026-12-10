"""
A tiny FAQ assistant that answers common questions instantly.
If it doesn't know the answer, a human agent replies from the admin dashboard.
"""

FAQ = [
    (("ship", "delivery", "deliver", "arrive"),
     "🚚 We ship worldwide. Orders over $100 ship free, otherwise shipping is $9.99. Delivery takes 3-7 working days."),
    (("return", "refund", "exchange"),
     "↩️ You can return any item within 30 days. Cancel unshipped orders from Profile → Orders and the refund is automatic."),
    (("track", "where is my order", "status"),
     "📦 Open Profile → Orders and click an order to see its live tracking timeline, or use the Track Order page."),
    (("pay", "card", "cash", "cod"),
     "💳 We accept card (demo mode for this project) and Cash on Delivery."),
    (("coupon", "discount", "promo", "code"),
     "🏷️ Try code WELCOME10 for 10% off your first order!"),
    (("hello", "hi", "salam", "hey"),
     "👋 Hi! I'm the NovaCart assistant. Ask me about shipping, returns, payments or tracking - or type your question and an agent will reply."),
]

FALLBACK = "Thanks for your message! A support agent will reply here shortly. 🙂"


def bot_reply(text: str) -> str:
    lower = text.lower()
    for keywords, answer in FAQ:
        if any(k in lower for k in keywords):
            return answer
    return FALLBACK
