output "instance_public_ip" {
  description = "Public IP of the instance"
  value       = oci_core_instance.glanalytics_instance.public_ip
}

output "instance_id" {
  description = "OCID of the instance"
  value       = oci_core_instance.glanalytics_instance.id
}

output "domain_url" {
  description = "Domain URL"
  value       = "https://${var.domain_name}"
}

output "ssh_command" {
  description = "SSH command to connect to the instance"
  value       = "ssh -i ${var.ssh_private_key_path} ubuntu@${oci_core_instance.glanalytics_instance.public_ip}"
}

output "cloudflare_dns_status" {
  description = "Cloudflare DNS records created"
  value = {
    root_record = cloudflare_record.root.hostname
    www_record  = cloudflare_record.www.hostname
  }
}
