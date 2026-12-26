Rails.application.routes.draw do
  # Rails boot-level health check (no database connectivity reporting).
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      # Database-aware health endpoint for the admin portal and monitors.
      get "/health", to: "health#show"

      scope "/auth" do
        get "/csrf", to: "auth#csrf"
        post "/login", to: "auth#login"
        post "/logout", to: "auth#logout"
        get "/me", to: "auth#me"
        post "/switch_hospital", to: "auth#switch_hospital"
      end

      get "/hospitals", to: "hospitals#index"

      post "/devices", to: "devices#create"
      patch "/devices/:device_id/activate", to: "devices#activate"
      patch "/devices/:device_id/revoke", to: "devices#revoke"

      # Centralized JSON 404 envelope for unmatched /api routes.
      match "*unmatched", to: "errors#not_found", via: :all
    end
  end
end
