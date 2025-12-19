variable "oci_tenancy_ocid" {
  description = "OCI Tenancy OCID"
  type        = string
}

variable "oci_user_ocid" {
  description = "OCI User OCID"
  type        = string
}

variable "oci_fingerprint" {
  description = "OCI API Key Fingerprint"
  type        = string
}

variable "oci_private_key_path" {
  description = "Path to OCI API Private Key"
  type        = string
}

variable "oci_region" {
  description = "OCI Region"
  type        = string
  default     = "us-ashburn-1"
}

variable "oci_compartment_ocid" {
  description = "OCI Compartment OCID"
  type        = string
}

variable "instance_shape" {
  description = "Instance shape (Always Free: VM.Standard.A1.Flex)"
  type        = string
  default     = "VM.Standard.A1.Flex"
}

variable "ssh_public_key_path" {
  description = "Path to SSH public key (must have .pem extension for Oracle Cloud)"
  type        = string
  default     = "~/.ssh/glanalytics_oci_public.pem"
}

variable "ssh_private_key_path" {
  description = "Path to SSH private key"
  type        = string
  default     = "~/.ssh/glanalytics_oci.pem"
}

variable "cloudflare_api_token" {
  description = "Cloudflare API Token"
  type        = string
  sensitive   = true
  default     = ""
}

variable "cloudflare_zone_name" {
  description = "Cloudflare Zone Name (e.g., example.com)"
  type        = string
  default     = ""
}

variable "domain_name" {
  description = "Domain name for the application"
  type        = string
  default     = "glanalytics.local"
}

variable "cloudflare_proxied" {
  description = "Whether to proxy through Cloudflare (enables DDoS protection, CDN)"
  type        = bool
  default     = true
}

variable "enable_cloudflare" {
  description = "Enable Cloudflare DNS management (set to false to skip DNS setup)"
  type        = bool
  default     = true
}

variable "jwt_secret" {
  description = "JWT Secret for application"
  type        = string
  sensitive   = true
}
