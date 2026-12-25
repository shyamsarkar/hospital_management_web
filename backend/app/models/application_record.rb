# Base record class shared by future API models.
class ApplicationRecord < ActiveRecord::Base
  primary_abstract_class
end
