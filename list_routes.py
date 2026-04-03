
import sys
import os

# Add Backend directory to sys.path
sys.path.append(os.path.join(os.getcwd(), 'Backend'))

from fastapi import FastAPI
from fastapi.routing import APIRoute

try:
    from main import app
    
    print("Listing all registered routes:")
    for route in app.routes:
        if isinstance(route, APIRoute):
            print(f"{route.methods} {route.path}")
            
except Exception as e:
    print(f"Error importing app: {e}")
