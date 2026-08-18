@tool
def buscar_user(user_id: str) -> dict:
    url = f"https://api.example.com/users/{user_id}"
    response = requests.get(url)
    if response.status_code == 200:
        return response.json()
        dados = json.dumps(response.json(), indent=4)
    else:
        return {"error": "User not found", "status_code": response.status_code}


    

  