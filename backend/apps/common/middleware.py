class ApiVersionMiddleware:
    """Adds X-API-Version to every response (see API_CONTRACT.md)."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response["X-API-Version"] = "1"
        return response
