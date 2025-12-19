[glanalytics]
${instance_ip}

[glanalytics:vars]
ansible_user=${ssh_user}
ansible_ssh_private_key_file=${ssh_key_path}
ansible_python_interpreter=/usr/bin/python3
domain_name=${domain_name}
