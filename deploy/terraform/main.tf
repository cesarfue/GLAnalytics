terraform {
  required_version = ">= 1.0"

  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 5.0"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.0"
    }
  }
}

# Oracle Cloud Infrastructure Provider
provider "oci" {
  tenancy_ocid     = var.oci_tenancy_ocid
  user_ocid        = var.oci_user_ocid
  fingerprint      = var.oci_fingerprint
  private_key_path = var.oci_private_key_path
  region           = var.oci_region
}

# Cloudflare Provider (Free tier available)
provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

# Get availability domains
data "oci_identity_availability_domains" "ads" {
  compartment_id = var.oci_tenancy_ocid
}

# Get latest Ubuntu image
data "oci_core_images" "ubuntu_images" {
  compartment_id           = var.oci_compartment_ocid
  operating_system         = "Canonical Ubuntu"
  operating_system_version = "22.04"
  shape                    = var.instance_shape
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}

# Create VCN (Virtual Cloud Network)
resource "oci_core_vcn" "glanalytics_vcn" {
  cidr_block     = "10.0.0.0/16"
  compartment_id = var.oci_compartment_ocid
  display_name   = "glanalytics-vcn"
  dns_label      = "glanalytics"
}

# Create Internet Gateway
resource "oci_core_internet_gateway" "glanalytics_ig" {
  compartment_id = var.oci_compartment_ocid
  vcn_id         = oci_core_vcn.glanalytics_vcn.id
  display_name   = "glanalytics-ig"
  enabled        = true
}

# Create Route Table
resource "oci_core_route_table" "glanalytics_route_table" {
  compartment_id = var.oci_compartment_ocid
  vcn_id         = oci_core_vcn.glanalytics_vcn.id
  display_name   = "glanalytics-route-table"

  route_rules {
    network_entity_id = oci_core_internet_gateway.glanalytics_ig.id
    destination       = "0.0.0.0/0"
    destination_type  = "CIDR_BLOCK"
  }
}

# Create Security List
resource "oci_core_security_list" "glanalytics_security_list" {
  compartment_id = var.oci_compartment_ocid
  vcn_id         = oci_core_vcn.glanalytics_vcn.id
  display_name   = "glanalytics-security-list"

  # Egress Rules - Allow all outbound
  egress_security_rules {
    destination = "0.0.0.0/0"
    protocol    = "all"
  }

  # Ingress Rules
  # SSH
  ingress_security_rules {
    protocol = "6" # TCP
    source   = "0.0.0.0/0"
    tcp_options {
      min = 22
      max = 22
    }
  }

  # HTTP
  ingress_security_rules {
    protocol = "6" # TCP
    source   = "0.0.0.0/0"
    tcp_options {
      min = 80
      max = 80
    }
  }

  # HTTPS
  ingress_security_rules {
    protocol = "6" # TCP
    source   = "0.0.0.0/0"
    tcp_options {
      min = 443
      max = 443
    }
  }

  # Backend API (optional, for testing)
  ingress_security_rules {
    protocol = "6" # TCP
    source   = "0.0.0.0/0"
    tcp_options {
      min = 3000
      max = 3000
    }
  }

  # ICMP
  ingress_security_rules {
    protocol = "1" # ICMP
    source   = "0.0.0.0/0"
  }
}

# Create Subnet
resource "oci_core_subnet" "glanalytics_subnet" {
  cidr_block        = "10.0.1.0/24"
  compartment_id    = var.oci_compartment_ocid
  vcn_id            = oci_core_vcn.glanalytics_vcn.id
  display_name      = "glanalytics-subnet"
  dns_label         = "glanalytics"
  route_table_id    = oci_core_route_table.glanalytics_route_table.id
  security_list_ids = [oci_core_security_list.glanalytics_security_list.id]
}

# Create Compute Instance (Always Free tier eligible)
resource "oci_core_instance" "glanalytics_instance" {
  availability_domain = data.oci_identity_availability_domains.ads.availability_domains[0].name
  compartment_id      = var.oci_compartment_ocid
  display_name        = "glanalytics-server"
  shape               = var.instance_shape

  # Shape config only for flexible shapes (ending with .Flex)
  dynamic "shape_config" {
    for_each = length(regexall("\\.Flex$", var.instance_shape)) > 0 ? [1] : []
    content {
      ocpus         = 1
      memory_in_gbs = 6
    }
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.glanalytics_subnet.id
    display_name     = "glanalytics-vnic"
    assign_public_ip = true
    hostname_label   = "glanalytics"
  }

  source_details {
    source_type = "image"
    source_id   = data.oci_core_images.ubuntu_images.images[0].id
  }

  metadata = {
    ssh_authorized_keys = file(var.ssh_public_key_path)
    user_data = base64encode(templatefile("${path.module}/cloud-init.yaml", {
      domain_name = var.domain_name
    }))
  }

  preserve_boot_volume = false
}

# Cloudflare DNS Records (conditional)
data "cloudflare_zone" "domain" {
  count = var.enable_cloudflare ? 1 : 0
  name  = var.cloudflare_zone_name
}

# A record for main domain
resource "cloudflare_record" "root" {
  count   = var.enable_cloudflare ? 1 : 0
  zone_id = data.cloudflare_zone.domain[0].id
  name    = var.domain_name
  value   = oci_core_instance.glanalytics_instance.public_ip
  type    = "A"
  ttl     = 1 # Auto
  proxied = var.cloudflare_proxied
}

# A record for www subdomain
resource "cloudflare_record" "www" {
  count   = var.enable_cloudflare ? 1 : 0
  zone_id = data.cloudflare_zone.domain[0].id
  name    = "www.${var.domain_name}"
  value   = oci_core_instance.glanalytics_instance.public_ip
  type    = "A"
  ttl     = 1 # Auto
  proxied = var.cloudflare_proxied
}

# Create Ansible inventory file
resource "local_file" "ansible_inventory" {
  content = templatefile("${path.module}/inventory.tpl", {
    instance_ip   = oci_core_instance.glanalytics_instance.public_ip
    ssh_user      = "ubuntu"
    ssh_key_path  = var.ssh_private_key_path
    domain_name   = var.domain_name
  })
  filename = "${path.module}/../ansible/inventory.ini"
}
