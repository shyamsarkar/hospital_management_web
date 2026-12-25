Rails.application.routes.draw do
  # Rails boot-level health check (no database connectivity reporting).
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      # Database-aware health endpoint for the admin portal and monitors.
      get "/health", to: "health#show"

      # Centralized JSON 404 envelope for unmatched /api routes.
      match "*unmatched", to: "errors#not_found", via: :all
    end
  end
end
